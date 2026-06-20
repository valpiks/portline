Portline for Windows
====================

First launch
------------
Run Portline as Administrator on the first launch.

Portline uses the Windows OpenSSH Authentication Agent service for SSH keys.
On some Windows installations this service is disabled or stopped by default.
Administrator permissions may be required once so Portline can enable/start it.

If SSH agent problems appear later
----------------------------------
If you see an ssh-agent problem after a later launch, close Portline and run it
as Administrator once again. After the Windows ssh-agent service is running, the
next normal launches should not need administrator permissions.

Typical messages include:
- ssh-agent is not available
- ssh-agent has no keys
- SSH_AUTH_SOCK is not set

Notes
-----
Portline does not store private key contents. Add your key to the Windows
OpenSSH agent when needed.
