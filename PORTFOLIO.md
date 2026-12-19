# Sai Sarvesh Thatoi’s portfolio

The static site is in `docs/`. It includes the full-screen pixel collapse and rebuild transitions, cropped ASCII portrait, portfolio sections and a chatbot that answers using the public profile data in `docs/profile.js`.

## Preview locally

Run the local server from the repository root.

```sh
python3 -m http.server 3000 --directory docs
```

Open `http://localhost:3000/` in a browser. The site needs no build step, API keys or backend service.

## Update your profile

Edit `docs/profile.js`. Change `availability.label` to update the status shown in the header, Contact section and chatbot. Set `availability.open` to `false` to remove the green availability indicator. You can edit the file in GitHub when you have write access.

Add a repository name as `repo` on a project under your GitHub account. For a link elsewhere, set `url` and `link`. Add competition projects and prototypes to `events`. Keep profile entries appropriate for public display.

## Publish on GitHub Pages

Push the portfolio files to the branch you want to publish. In the repository, open **Settings → Pages**. Under **Build and deployment**, select **Deploy from a branch**, choose that branch and the **/docs** folder, and save. GitHub Pages shows the URL after deployment.

For another static web host, deploy the contents of `docs/` as the document root.
