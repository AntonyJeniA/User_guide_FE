#!/bin/sh

# Define source and target directories
SOURCE_DIR="/tmp_html"
APP_FOLDER="/usr/share/nginx/html"
ENVIRONMENT="build"

echo "Starting container setup..."

# Ensure the target directory exists
mkdir -p "$APP_FOLDER"

# Sync only new or changed files from /usr/share/nginx/html to /var/www/html
echo "Syncing application files from $SOURCE_DIR to $APP_FOLDER"


echo "[ 💡 ] Checking the Existing Project"
if [ -d "$SOURCE_DIR" ] && [ "$(ls -A "$SOURCE_DIR")" ]; then
    echo "[ 💡 ] Files found in SOURCE_DIR:"
    ls -l "$SOURCE_DIR"
    echo "[ ⏳ ] Syncing the files...."

    if [ "$ENVIRONMENT" = "build" ]; then
        echo "[ 💡 ] Files Delete and sync:"
        # rsync -avh --ignore-existing "$SOURCE_DIR/." "$APP_FOLDER"
         /usr/bin/rsync -avh --delete "$SOURCE_DIR/." "$APP_FOLDER"
    else
        # echo "[ 💡 ] Files ignore existing and sync:"
        # rm -rf "$APP_FOLDER/robots.txt"
        # rsync -avh --ignore-existing "$SOURCE_DIR/." "$APP_FOLDER"
        # echo "[ 💡 ] Files sync:"
        # rsync -avh "$SOURCE_DIR/." "$APP_FOLDER"
        echo "[ 💡 ] Files sync with delete:"
        /usr/bin/rsync -avh --delete "$SOURCE_DIR/." "$APP_FOLDER"
    fi
fi



echo "[ 💡 ] Creating Log Folders and files"
mkdir -p /var/log/nginx \
 && touch /var/log/nginx/error.log \
 && chmod -R 755 /var/log/nginx

echo "[ ⏳ ] Starting nginx service..."
nginx

# Check and copy Apache Configuration file if not already present
if [ -f "/vsftpd.conf" ]; then
    echo "[ ⏳ ] Copying VSFTPD Configuration file..."
     /usr/bin/cp /vsftpd.conf /etc/vsftpd.conf
    echo "[ ✅ ] VSFTPD Configuration file copied successfully!"
fi


# Start SSH service
echo "[ ⏳ ] Starting SSH service..."
/usr/sbin/sshd || {
    echo "++ Starting sshd service failed..."
}

# Start FTP service
echo "[ ⏳ ] Starting FTP service..."
/usr/sbin/vsftpd /etc/vsftpd.conf &


# Keep the container running
tail -f /dev/null