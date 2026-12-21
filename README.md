# Malik Hacini

Personal academic site built with Jekyll 4.4. The layouts, author sidebar,
navigation, publication collection and Pages workflow are adapted from
[Academic Pages](https://github.com/academicpages/academicpages.github.io/tree/c433dbd4f9f8295b9c010e33d764699220abf83b).
The theme is kept locally with a custom stylesheet and no build-time JavaScript.

## Preview

With Ruby 3.4 and Bundler installed, run the following from the repository root.

```sh
bundle install
bundle exec jekyll serve
```

Open [localhost:4000](http://localhost:4000/). Jekyll watches Markdown and
template changes. Restart it after editing `_config.yml`.

## Edit

- Add dated announcements in `_includes/news.md`.
- Write the introduction in `_pages/about.md`.
- Edit `_pages/teaching.md` and `_pages/cv.md` directly.
- Add resources to `_data/resources.yml` under the relevant subject in display order.
  Include `title`, `type`, `url` (or `chapters`) and `tags` for every entry.
  Tags power search without appearing in the list. Include useful topic names,
  abbreviations and French or English equivalents. Search already understands
  format variants like `book`, `books`, `livre` and `livres`. Optional fields are
  `author`, `year`, `note` and `level`. Set `starred: true` to mark a favorite.
  Combine keywords like `star books physics` to narrow the results.
  Keep YouTube videos and playlists as separate entries in their channel's
  section. Set `channel: "@3blue1brown"` to match a channel by its URL path.
  Without that field, an exact author and channel title match also works.
  Browsing groups the links, while search lists each match separately.
  A playlist's `videos` list contains YouTube `id`, `title`, `tags` and an
  optional `author` per video. Keep the videos in playback order. Search
  includes every video's title and tags in the parent playlist automatically.
- Replace `files/malik-hacini-cv.pdf` separately when the PDF changes.
- Add a Markdown file per paper in `_publications/`. Copy an existing record.
  Set `selected: true` to feature it on the homepage. The full list also
  includes each paper’s Markdown summary.
- Update profile links in `_config.yml` and the menu in `_data/navigation.yml`.
- Regenerate the neural manifold illustration with `python _scripts/manifold.py` (NumPy). The site build uses the committed SVG.

## Publish

Every push to `main` builds and deploys [the site](https://malik-hacini.github.io/).
Use `gh run list --workflow pages.yml` to check the latest deployment.
To redeploy without a new commit, run `gh workflow run pages.yml --ref main`.

## Credits

The Academic Pages license is in [LICENSE](LICENSE). Source Sans 3 and
Source Serif 4 ship with their SIL Open Font Licenses in `assets/fonts/`.
The GitHub, LinkedIn and ORCID glyphs in `images/icons.svg` come from
[Font Awesome Free](https://fontawesome.com/), converted to SVG under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
