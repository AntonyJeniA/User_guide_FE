#!/bin/bash

# Ensure proper usage
if [ "$#" -ne 1 ]; then
    echo "Usage: $0 {build|dev|uat|prod}"
    exit 1
fi

# Check for dependencies
if ! command -v jq &> /dev/null; then
  echo "⚠️ jq is not installed. Attempting to install..."

  if command -v apt &> /dev/null; then
    sudo apt update && sudo apt install -y jq
  elif command -v apk &> /dev/null; then
    apk add --no-cache jq
  else
    echo "❌ Could not detect package manager. Please install 'jq' manually."
    exit 1
  fi
fi

BUILD_ENV="$1"

# Accept either dev/uat/prod or build variants
if [[ ! "$BUILD_ENV" =~ ^(dev|uat|prod|build)$ ]]; then
    echo "Usage: ./build.sh {dev|uat|prod|build}"
    exit 1
fi

CONFIG_FILE="config.json"
APP_PREFIX=$(jq -r '."app-prefix"' "$CONFIG_FILE")
APP_NAME=$(jq -r '."app-name"' "$CONFIG_FILE")
APP_SUFFIX=$(jq -r '."app-suffix"' "$CONFIG_FILE")
APP_FOLDER=$(jq -r '."app-folder"' "$CONFIG_FILE")


# Validate APP_PREFIX
if [ -z "$APP_PREFIX" ]; then
    echo "[ ❌ ] Error: APP_PREFIX must be set in config.json"
    exit 1
fi


# Validate APP_NAME
if [ -z "$APP_NAME" ]; then
    echo "[ ❌ ] Error: APP_NAME must be set in config.json"
    exit 1
fi

# Start with the core name
CONTAINER_NAME="${APP_PREFIX}"

# Add app name if not empty
if [ -n "$APP_NAME" ]; then
  CONTAINER_NAME="${CONTAINER_NAME}.${APP_NAME}"
fi

# Add suffix if not empty
if [ -n "$APP_SUFFIX" ]; then
  CONTAINER_NAME="${CONTAINER_NAME}.${APP_SUFFIX}"
fi
APP_NAME="${CONTAINER_NAME}"

# Add build environment
CONTAINER_NAME="${CONTAINER_NAME}.${BUILD_ENV}"


# Check if the container exists
if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo "[ 🔄 ] Removing existing container: $CONTAINER_NAME"
    docker rm -f "$CONTAINER_NAME"
else
    echo "[ ✅ ] No existing container named $CONTAINER_NAME"
fi

source port-validate.sh "$1"
CONFIG_FILE="config.json"


REMOTE_BUILD_FOLDER=$(jq -r '."remote-build-folder"' "$CONFIG_FILE")

APP_DOMAIN_NAME=$(jq -r '."app-domain-name"' "$CONFIG_FILE")
DOCKER_IMAGE_TAG_VERSION=$(jq -r '."docker-image-tag-version"' "$CONFIG_FILE")

BASE_DOCKER_IMAGE_TO_USE=$(jq -r '."base-docker-image-to-use"' "$CONFIG_FILE")

TAG="${BUILD_ENV}.${DOCKER_IMAGE_TAG_VERSION}"

KEY="${BUILD_ENV}-port"
APP_PORT=$(jq -r --arg key "$KEY" '.[$key]' "$CONFIG_FILE")

KEY="${BUILD_ENV}-no-of-port"
NO_OF_PASSIVE_PORT=$(jq -r --arg key "$KEY" '.[$key]' "$CONFIG_FILE")

KEY_SSH="${BUILD_ENV}-ssh-port"
APP_SSH_PORT=$(jq -r --arg key "$KEY_SSH" '.[$key]' "$CONFIG_FILE")

KEY_FTP="${BUILD_ENV}-ftp-port"
APP_FTP_PORT=$(jq -r --arg key "$KEY_FTP" '.[$key]' "$CONFIG_FILE")

KEY_PASV_MIN="${BUILD_ENV}-pasv-min-port"
APP_PASV_MIN_PORT=$(jq -r --arg key "$KEY_PASV_MIN" '.[$key]' "$CONFIG_FILE")

KEY_PASV_MAX="${BUILD_ENV}-pasv-max-port"
APP_PASV_MAX_PORT=$(jq -r --arg key "$KEY_PASV_MAX" '.[$key]' "$CONFIG_FILE")

# Default values
CONTAINER_PORT=$(jq -r '."container-app-port"' "$CONFIG_FILE")
CONTAINER_SSH_PORT=$(jq -r '."container-ssh-port"' "$CONFIG_FILE")
CONTAINER_FTP_PORT=$(jq -r '."container-ftp-port"' "$CONFIG_FILE")

CONTAINER_PASV_MIN_PORT=$(jq -r '."container-pasv-min-port"' "$CONFIG_FILE")
CONTAINER_PASV_MAX_PORT=$(jq -r '."container-pasv-max-port"' "$CONFIG_FILE")

HOST_PORT="${APP_PORT}"
HOST_SSH_PORT="${APP_SSH_PORT}"
HOST_FTP_PORT="${APP_FTP_PORT}"
HOST_PASV_MIN_PORT="${APP_PASV_MIN_PORT}"
HOST_PASV_MAX_PORT="${APP_PASV_MAX_PORT}"

# Set environment-specific variables
case "$BUILD_ENV" in
    build)
        ENV_FILE="envs/env_01.${BUILD_ENV}"
        PERSISTENCE_VOLUME="$(pwd)/${BUILD_ENV}"
        ;;
    dev)
        ENV_FILE="envs/env_02.${BUILD_ENV}"
        PERSISTENCE_VOLUME="/mnt/nfs/k8s_${BUILD_ENV}.${APP_DOMAIN_NAME}/${APP_NAME}/"
        ;;
    uat)
        ENV_FILE="envs/env_03.${BUILD_ENV}"
        PERSISTENCE_VOLUME="/mnt/nfs/k8s_${BUILD_ENV}.${APP_DOMAIN_NAME}/${APP_NAME}/"
        ;;
    prod)
        ENV_FILE="envs/env_04.${BUILD_ENV}"
        PERSISTENCE_VOLUME="/mnt/nfs/k8s_${BUILD_ENV}.${APP_DOMAIN_NAME}/${APP_NAME}/"
        ;;
    *)
        echo "Invalid BUILD_ENV: $BUILD_ENV. Use build, dev, uat, or prod."
        exit 1
        ;;
esac

if ! docker image "${BASE_DOCKER_IMAGE_TO_USE}" > /dev/null 2>&1; then
    echo "Image ${BASE_DOCKER_IMAGE_TO_USE} not found in local. Pulling base image..."
    docker pull "${BASE_DOCKER_IMAGE_TO_USE}"
fi

DOCKER_IMAGE="${APP_NAME}:${TAG}"


# Check if the environment file exists
if [ ! -f ${ENV_FILE} ]; then
    echo "Environment file $ENV_FILE not found!"
    exit 1
fi

NEW_ENV_FILE=$ENV_FILE
echo "New Env File : $NEW_ENV_FILE"

sed -i "s|^ENV APP_FOLDER=.*|ENV APP_FOLDER=${APP_FOLDER}|" docker/Dockerfile

sed -i "s|^FROM .*|FROM $BASE_DOCKER_IMAGE_TO_USE|" docker/Dockerfile
sed -i "s|^COPY envs/.*|COPY $ENV_FILE /tmp_html/env.js|" docker/Dockerfile
HOST_PASV_MAX_PORT=$((HOST_PASV_MIN_PORT + NO_OF_PASSIVE_PORT - 1))
sed -i "s/^[[:space:]]*EXPOSE[[:space:]]\+80.*$/EXPOSE 80 22 21 ${HOST_PASV_MIN_PORT}-${HOST_PASV_MAX_PORT}/" docker/Dockerfile

sed -i "s/^pasv_min_port.*/pasv_min_port=${HOST_PASV_MIN_PORT}/" src_dependencies/vsftpd.conf
sed -i "s/^pasv_max_port.*/pasv_max_port=${HOST_PASV_MAX_PORT}/" src_dependencies/vsftpd.conf

sed -i "s/^ENVIRONMENT=.*/ENVIRONMENT=\"$BUILD_ENV\"/" docker/launch.sh
sed -i "s#^APP_FOLDER=.*#APP_FOLDER=\"$APP_FOLDER\"#" docker/launch.sh

TARGET_LINE="      - export TARGET_PATH=\"\${NFS_DIRECTORY}mydocuments/k8s-apps/${REMOTE_BUILD_FOLDER}/${APP_NAME}/docker/v02/\""
echo "$TARGET_LINE"
sed -i "s|.*- export TARGET_PATH.*|$TARGET_LINE|" .gitlab-ci.yml

# Try installing via apt
if ! command -v dos2unix &> /dev/null; then
    echo "📦 Installing dos2unix via apt..."
    sudo apt update && sudo apt install -y dos2unix
    echo "✅ dos2unix installed via apt."
fi

dos2unix src_dependencies/vsftpd.conf
dos2unix docker/launch.sh
dos2unix docker/Dockerfile
dos2unix .gitlab-ci.yml

# Build Docker image with env vars from .env
# source "$ENV_FILE"
docker build --pull=false --no-cache \
  -f docker/Dockerfile \
  -t "${DOCKER_IMAGE}" \
   . || {
      echo "++ Failed to build the docker Image"
      exit 1
    }

mkdir -p "${PERSISTENCE_VOLUME}/log/nginx"
touch "${PERSISTENCE_VOLUME}/log/nginx/error.log"
chmod -R 755 "${PERSISTENCE_VOLUME}/log/nginx"


# Timestamp
TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")

# Docker run command (as a variable)
# Multi-line docker run command
DOCKER_CMD=$(cat <<EOF
docker run -d \
  --name "$CONTAINER_NAME" \
  -p "$HOST_PORT:$CONTAINER_PORT" \
  -p "${HOST_SSH_PORT}:$CONTAINER_SSH_PORT" \
  -p "${HOST_FTP_PORT}:${CONTAINER_FTP_PORT}" \
  -p "${HOST_PASV_MIN_PORT}-${HOST_PASV_MAX_PORT}:${HOST_PASV_MIN_PORT}-${HOST_PASV_MAX_PORT}" \
  -v "${PERSISTENCE_VOLUME}/source_code":"${APP_FOLDER}" \
  -v "${PERSISTENCE_VOLUME}/attachments":/attachments/ \
  -v "${PERSISTENCE_VOLUME}/backup":/backup/ \
  -v "${PERSISTENCE_VOLUME}/log":/var/log/ \
  --restart=always \
  "$DOCKER_IMAGE"
EOF
)

# Convert to single line (replace newlines and extra spaces)
DOCKER_CMD_SINGLE_LINE=$(echo "$DOCKER_CMD" | tr '\n' ' ' | sed 's/  */ /g' | sed 's/\\//g' | sed 's/ *$//')

# Log file
LOG_FILE="./history.log"

# Append to log in one line
echo "[$TIMESTAMP] [Initiated] [$DOCKER_IMAGE] [$CONTAINER_NAME] [$DOCKER_CMD_SINGLE_LINE]" >> "$LOG_FILE"

# Execute the docker run command
eval "$DOCKER_CMD"
EXIT_CODE=$?
# Re-fetch timestamp for accurate end log time
END_TIMESTAMP=$(date "+%Y-%m-%d %H:%M:%S")

if [ $EXIT_CODE -eq 0 ]; then
    echo "[$END_TIMESTAMP] [Start] [$DOCKER_IMAGE] [$CONTAINER_NAME] [$DOCKER_CMD_SINGLE_LINE]" >> "$LOG_FILE"
else
    echo "[$END_TIMESTAMP] [Failed] [$DOCKER_IMAGE] [$CONTAINER_NAME] [$DOCKER_CMD_SINGLE_LINE]" >> "$LOG_FILE"
fi




# Verify if the container is running
if [ "$(docker ps -f "name=^$CONTAINER_NAME$" --format "{{.Names}}" | wc -l)" -eq 1 ]; then
    echo "Container $CONTAINER_NAME is running on port $HOST_PORT"
else
    echo "Failed to start the container $CONTAINER_NAME."
    exit 1
fi