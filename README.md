# Roam Extras

Small addons for the Pi Roam page, in one repository: one folder per plugin under `plugins/`.

## Plugins

- `plugins/projects-group` (`roam-extras.projects-group`): a **Projects** group in the coding rail. Create a project
  from a folder (new or existing) and start a conversation in it; its conversations live below the project.

## Install

```sh
pi-roam plugin install git:github.com/<you>/roam-extras
```

Or add the repository's folder on the Plugins page (**Add plugin**).

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
npm run test:page
```
