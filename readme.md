## How to run

```
docker build -t fe_users .

docker run -d -p 8081:80 --name fe_users fe_users
```

## Domain Access
- LOCAL_BUILD `http://localhost:8081/`
- DEV `https://dev.mnserviceproviders.com/fe_users/`
- UAT `https://uat.mnserviceproviders.com/fe_users/`
- Production `https://mnserviceproviders.com/fe_users/`

## Default MetaData
- Local Working Directory `/mnt/d/WorkingDatas/0007-infra_configurations/infra-template-nginx`
- SCM Repo `git@scm1.mnsp.co.in:infra_self/mnsp_chatbot.git`

## Building App
```
bash ./build.sh build
bash -x ./build.sh dev
bash -x ./build.sh uat
bash -x ./build.sh prod
```

## Open Integrated Terminal with UBUNTU (For pushing to new repository)

```
git init
git remote add origin git@scm1.mnsp.co.in:ug_tour/fe_ug_tour.git
git fetch origin

git checkout -b main origin/main
git checkout -b development origin/development
```

## Below command used for Ceating new branch

```
git checkout -b initial_setup
git status
```

## For Updaing to the repository

```
git add .
git commit -m 'update the url commit'
git push
OR
git push --set-upstream origin development_v1
```

## Git Clone

```
git clone -b initial_setup git@scm1.mnsp.co.in:infra_self/billing_app_v2.git .
```

## Pull the latest repository
```
git checkout -- readme.md
git pull origin initial_setup
```

## Reset and Pull
```
git reset --hard
git pull origin development_v1
```