Portline for macOS
==================

Install
-------
1. Open this DMG.
2. Drag Portline.app to Applications.
3. Open Portline from Applications.

If macOS blocks the app
-----------------------
This build is ad-hoc signed and not notarized. If Gatekeeper blocks the first
launch, open Terminal in the mounted DMG folder and run:

  ./fix-macos-quarantine.sh

The script asks for your password if needed, removes the quarantine flag from
/Applications/Portline.app, and fixes application permissions.

Manual commands
---------------
You can run the same steps manually:

  sudo xattr -rd com.apple.quarantine /Applications/Portline.app
  sudo chmod -R 755 /Applications/Portline.app

Data
----
Portline stores app data in:

  ~/Library/Application Support/portline
