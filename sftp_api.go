package main

import (
	"bytes"
	"encoding/base64"
	"errors"
	"fmt"
	"io"
	"os"
	"path"
	"path/filepath"
	"portline/client"
	"sort"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/pkg/sftp"
	wailsruntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

const maxEditableSFTPFileSize = 2 * 1024 * 1024

type SFTPEntry struct {
	Name    string `json:"name"`
	Path    string `json:"path"`
	IsDir   bool   `json:"isDir"`
	Size    int64  `json:"size"`
	Mode    string `json:"mode"`
	ModTime string `json:"modTime"`
}

type SFTPReadFileResult struct {
	Path     string `json:"path"`
	Content  string `json:"content"`
	Encoding string `json:"encoding"`
	Size     int64  `json:"size"`
}

type SFTPWriteFileInput struct {
	ServerID int64  `json:"serverId"`
	Path     string `json:"path"`
	Content  string `json:"content"`
	Backup   bool   `json:"backup"`
}

type SFTPUploadFileInput struct {
	ServerID  int64  `json:"serverId"`
	RemoteDir string `json:"remoteDir"`
	Name      string `json:"name"`
	Data      string `json:"data"`
	Overwrite bool   `json:"overwrite"`
	Backup    bool   `json:"backup"`
}

func cleanRemotePath(value string) (string, error) {
	value = strings.TrimSpace(value)
	if strings.ContainsRune(value, '\x00') {
		return "", errors.New("remote path contains null byte")
	}
	if value == "" {
		return ".", nil
	}
	return path.Clean(value), nil
}

func (a *App) withSFTP(serverID int64, fn func(*sftp.Client) error) error {
	if serverID == 0 {
		return errors.New("server is required")
	}

	sshClient, sftpClient, err := client.NewSFTPClientForServer(a.db, serverID)
	if err != nil {
		return err
	}
	defer sshClient.Close()
	defer sftpClient.Close()

	return fn(sftpClient)
}

func (a *App) SFTPList(serverID int64, remotePath string) ([]SFTPEntry, error) {
	remotePath, err := cleanRemotePath(remotePath)
	if err != nil {
		return nil, err
	}

	var result []SFTPEntry

	err = a.withSFTP(serverID, func(c *sftp.Client) error {
		items, err := c.ReadDir(remotePath)
		if err != nil {
			return err
		}

		result = make([]SFTPEntry, 0, len(items))
		for _, item := range items {
			result = append(result, SFTPEntry{
				Name:    item.Name(),
				Path:    path.Join(remotePath, item.Name()),
				IsDir:   item.IsDir(),
				Size:    item.Size(),
				Mode:    item.Mode().String(),
				ModTime: item.ModTime().Format(time.RFC3339),
			})
		}

		sort.Slice(result, func(i, j int) bool {
			if result[i].IsDir != result[j].IsDir {
				return result[i].IsDir
			}
			return strings.ToLower(result[i].Name) < strings.ToLower(result[j].Name)
		})

		return nil
	})

	return result, err
}

func (a *App) ReadSFTPFile(serverID int64, remotePath string) (SFTPReadFileResult, error) {
	remotePath, err := cleanRemotePath(remotePath)
	if err != nil {
		return SFTPReadFileResult{}, err
	}

	var result SFTPReadFileResult

	err = a.withSFTP(serverID, func(c *sftp.Client) error {
		info, err := c.Stat(remotePath)
		if err != nil {
			return err
		}
		if info.IsDir() {
			return errors.New("cannot read directory")
		}
		if info.Size() > maxEditableSFTPFileSize {
			return fmt.Errorf("file is too large: %d bytes", info.Size())
		}

		file, err := c.Open(remotePath)
		if err != nil {
			return err
		}
		defer file.Close()

		data, err := io.ReadAll(io.LimitReader(file, maxEditableSFTPFileSize+1))
		if err != nil {
			return err
		}
		if len(data) > maxEditableSFTPFileSize {
			return errors.New("file is too large")
		}
		if bytes.Contains(data, []byte{0}) {
			return errors.New("file appears to be binary")
		}
		if !utf8.Valid(data) {
			return errors.New("file is not valid UTF-8")
		}

		result = SFTPReadFileResult{
			Path:     remotePath,
			Content:  string(data),
			Encoding: "utf-8",
			Size:     info.Size(),
		}
		return nil
	})

	return result, err
}

func createSFTPBackup(c *sftp.Client, remotePath string) error {
	info, err := c.Stat(remotePath)
	if err != nil {
		return err
	}
	if info.IsDir() {
		return errors.New("cannot backup directory")
	}

	src, err := c.Open(remotePath)
	if err != nil {
		return err
	}
	defer src.Close()

	backupPath := fmt.Sprintf("%s.bak-%s", remotePath, time.Now().Format("20060102-150405"))
	dst, err := c.OpenFile(backupPath, os.O_CREATE|os.O_WRONLY|os.O_EXCL)
	if err != nil {
		return err
	}
	defer dst.Close()

	if _, err := io.Copy(dst, src); err != nil {
		_ = c.Remove(backupPath)
		return err
	}

	return c.Chmod(backupPath, info.Mode().Perm())
}

func (a *App) SFTPWriteFile(input SFTPWriteFileInput) error {
	remotePath, err := cleanRemotePath(input.Path)
	if err != nil {
		return err
	}
	if remotePath == "." {
		return errors.New("file path is required")
	}

	return a.withSFTP(input.ServerID, func(c *sftp.Client) error {
		mode := os.FileMode(0644)
		if info, err := c.Stat(remotePath); err == nil {
			if info.IsDir() {
				return errors.New("cannot write directory")
			}
			mode = info.Mode().Perm()
		}

		if input.Backup {
			if err := createSFTPBackup(c, remotePath); err != nil {
				return err
			}
		}

		file, err := c.OpenFile(remotePath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC)
		if err != nil {
			return err
		}

		if _, err := io.WriteString(file, input.Content); err != nil {
			_ = file.Close()
			return err
		}
		if err := file.Close(); err != nil {
			return err
		}

		return c.Chmod(remotePath, mode)
	})
}

func (a *App) SFTPMkdir(serverID int64, remotePath string) error {
	remotePath, err := cleanRemotePath(remotePath)
	if err != nil {
		return err
	}
	if remotePath == "." {
		return errors.New("directory path is required")
	}
	return a.withSFTP(serverID, func(c *sftp.Client) error {
		return c.Mkdir(remotePath)
	})
}

func (a *App) SFTPRemove(serverID int64, remotePath string) error {
	remotePath, err := cleanRemotePath(remotePath)
	if err != nil {
		return err
	}
	if remotePath == "." || remotePath == "/" {
		return errors.New("refusing to remove this path")
	}

	return a.withSFTP(serverID, func(c *sftp.Client) error {
		info, err := c.Stat(remotePath)
		if err != nil {
			return err
		}
		if info.IsDir() {
			return c.RemoveDirectory(remotePath)
		}
		return c.Remove(remotePath)
	})
}

func (a *App) SFTPRename(serverID int64, oldPath string, newPath string) error {
	oldPath, err := cleanRemotePath(oldPath)
	if err != nil {
		return err
	}
	newPath, err = cleanRemotePath(newPath)
	if err != nil {
		return err
	}
	if oldPath == "." || newPath == "." {
		return errors.New("old path and new path are required")
	}

	return a.withSFTP(serverID, func(c *sftp.Client) error {
		return c.Rename(oldPath, newPath)
	})
}

func (a *App) SFTPSelectLocalFileAndUpload(serverID int64, remoteDir string) (bool, error) {
	remoteDir, err := cleanRemotePath(remoteDir)
	if err != nil {
		return false, err
	}

	localPath, err := wailsruntime.OpenFileDialog(a.ctx, wailsruntime.OpenDialogOptions{
		Title: "Upload file",
	})
	if err != nil {
		return false, err
	}
	if localPath == "" {
		return false, nil
	}

	err = a.withSFTP(serverID, func(c *sftp.Client) error {
		targetPath := path.Join(remoteDir, filepath.Base(localPath))

		if _, err := c.Stat(targetPath); err == nil {
			return errors.New("remote file already exists")
		}

		src, err := os.Open(localPath)
		if err != nil {
			return err
		}
		defer src.Close()

		dst, err := c.Create(targetPath)
		if err != nil {
			return err
		}
		defer dst.Close()

		_, err = io.Copy(dst, src)
		return err
	})

	return err == nil, err
}

func (a *App) SFTPUploadFile(input SFTPUploadFileInput) error {
	remoteDir, err := cleanRemotePath(input.RemoteDir)
	if err != nil {
		return err
	}
	if input.ServerID == 0 {
		return errors.New("server is required")
	}

	fileName := filepath.Base(input.Name)
	if fileName == "." || fileName == "/" || fileName == "" {
		return errors.New("file name is required")
	}

	data, err := base64.StdEncoding.DecodeString(input.Data)
	if err != nil {
		return err
	}

	return a.withSFTP(input.ServerID, func(c *sftp.Client) error {
		targetPath := path.Join(remoteDir, fileName)

		if _, err := c.Stat(targetPath); err == nil {
			if !input.Overwrite {
				return errors.New("remote file already exists")
			}
			if input.Backup {
				if err := createSFTPBackup(c, targetPath); err != nil {
					return err
				}
			}
		}

		dst, err := c.OpenFile(targetPath, os.O_CREATE|os.O_WRONLY|os.O_TRUNC)
		if err != nil {
			return err
		}
		defer dst.Close()

		_, err = io.Copy(dst, bytes.NewReader(data))
		return err
	})
}

func (a *App) SFTPDownloadFile(serverID int64, remotePath string) error {
	remotePath, err := cleanRemotePath(remotePath)
	if err != nil {
		return err
	}

	localPath, err := wailsruntime.SaveFileDialog(a.ctx, wailsruntime.SaveDialogOptions{
		Title:                "Download file",
		DefaultFilename:      path.Base(remotePath),
		CanCreateDirectories: true,
	})
	if err != nil || localPath == "" {
		return err
	}

	return a.withSFTP(serverID, func(c *sftp.Client) error {
		info, err := c.Stat(remotePath)
		if err != nil {
			return err
		}
		if info.IsDir() {
			return errors.New("cannot download directory")
		}

		src, err := c.Open(remotePath)
		if err != nil {
			return err
		}
		defer src.Close()

		dst, err := os.Create(localPath)
		if err != nil {
			return err
		}
		defer dst.Close()

		_, err = io.Copy(dst, src)
		return err
	})
}
