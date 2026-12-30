# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.2.0] - 2026-12-30

### Features

- draw contour lines when the server has contour-vector, closes #41 ([ca1a7f6](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/ca1a7f66a7335a4efcf23a7c1d07160fd7c28729))
- draw water depths when the server has bathymetry-vector ([7dc364d](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/7dc364d5210957a944be9fbd92e1ea1e5d9aecbe))

### Bug Fixes

- draw OpenFreeMap and Protomaps tiles again, without the contour and bathymetry options their styles reject ([699697b](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/699697b9c2802e5d837c70d34fb7ddc0773bfe29))
- type the inspector with MapLibre's style specification, to compile with MapLibre 6.23 ([f172a62](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/f172a625a6782d0e101c02b332ac643973dc2f52))
- change the colors that follow another one along with it, such as those of the POI categories ([aa3b3fb](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/aa3b3fb3cebbad9be9c86dc76bbdbc28e4f7ff93))
- update svelte to version 5.63.1 ([8b28a28](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/8b28a2888b4c2a22c2d36fe984feb81a11398451))

### Code Refactoring

- replace the class directives and const tags that Svelte deprecates ([6263286](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/62632866b085158414f9e7393a8596ba59831e69))

### Tests

- list contour lines and water depths as options without a control yet ([6cd9933](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/6cd993365c1062a4d6be0204350fb63e7967903f))

### Chores

- update devDependencies to latest versions ([7f969c7](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/7f969c7b3051d07f2c3eac734ef0ad4259ee1aba))

## [3.1.3] - 2026-12-02

### Bug Fixes

- stop the export and import dialogs collapsing in Safari (#40) ([90c5ff8](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/90c5ff8bfdb55ac6adfd66480d046f173dc0bc41))

### Build System

- **deps-dev:** bump the npm group with 4 updates ([5e31a6d](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/5e31a6d551cc03fcc6e13399d60434da27ff9e3a))
- **deps:** bump versatiles-org/node-release-tool/.github/workflows/release.yml ([1652ed1](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/1652ed1eb50bdfba0d940e09de5b031c94ca6e5f))

### Chores

- update devDependencies to latest versions ([69c7263](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/69c7263ac86ac0bc5203f62aa99aca511b0b0a86))
- update @playwright/test and vite to latest versions ([fd5e2e0](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/fd5e2e0dd4a1640301ea71f5d58cfa973c3dcc34))

## [3.1.2] - 2026-11-26

### Chores

- update dependencies, @versatiles/style to 9.1.3 ([b0d8b1e](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/b0d8b1ec651c4d17bf396d03286357119fb0231d))

## [3.1.1] - 2026-11-23

### Documentation

- link the full description of the colour-scheme convention in versatiles-frontend ([dd23a3e](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/dd23a3e4eee8a44d6b8cd533772344e3cb854eab))

### Chores

- update @versatiles/style and svelte dependencies to latest versions ([5091822](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/5091822639907447de60f66121f7553babb64fe6))

## [3.1.0] - 2026-11-19

### Features

- keep the option changes when switching the base style ([98f7d31](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/98f7d31b15f957c67e23a0557ddbf50d806b7ac9))
- add the opt-in quick-style bar that stands for the closed styler ([dd34408](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/dd34408a5adf3c7b53694736e45322694e55d905))
- give the map's controls dark colors on dark styles ([544e9ba](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/544e9ba2bbab8510d16d9529dfd2b0ad80371a1a))
- add the darkControls option to keep every control light on dark styles ([4fd8c61](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/4fd8c616da75db0509c04cc7cec2bcd71db62285))
- set the map container's color-scheme by its style and darken only MapLibre's own controls ([0f2fa0c](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/0f2fa0cf0fdeecfc501c27089a52d5a8fab4d354))
- signal the map's colour scheme with data-color-scheme and let only controls that opt in follow it ([0a989e5](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/0a989e5023f5d0f9d7489ea9efc893974202f01c))

### Bug Fixes

- leave the control icons uninverted in forced colors mode ([4e14403](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/4e14403b6a71c2d05aeb2630bab9aed33707122c))
- leave the controls of a map without data-color-scheme light, even on a dark page ([fcb4592](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/fcb4592adcd0bff7d7a2c5bc583ad0d0f07bfece))

### Documentation

- say in the README that switching the base style keeps the changes ([d08406b](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/d08406bf759ee25618a344450a4a0bab2fc71934))
- **demo:** show the quick-style bar in the GitHub Pages demo ([19dcf5c](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/19dcf5cf28177129d30958597588f3560bbf648a))

### CI/CD

- run the release gate in CI and drop the duplicate e2e jobs from the release workflow (#37) ([eccb915](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/eccb91557c7374a844a677ba72ea3c7f1da16d1b))

### Chores

- update dependencies in package.json ([7ea0625](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/7ea0625f66c71b9e3537d8963ae325f9f4aa8fc1))

### Styles

- add missing comma ([09c9f60](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/09c9f60f3cd160967eb4725dc577771042ece358))
- format Svelte components with prettier-plugin-svelte 4.2 ([67f30f8](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/67f30f8609f8dc414c00a50dfd5baa28fb31ff0d))

## [3.0.2] - 2026-11-11

### CI/CD

- **release:** publish to npm from the release workflow with trusted publishing, closes #37 ([d8f94c9](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/d8f94c902f44bbe7b7682b4706e49dbbee0efdc8))

### Chores

- update @versatiles/release-tool to version 2.22.0 in package.json and package-lock.json ([68cc6e0](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/68cc6e02d25582f7387a51478a43e6802461db75))
- update @versatiles/release-tool to version 2.23.0 in package.json and package-lock.json ([9a64e00](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/9a64e00b6b42dcd76074a4d56598a5ad26513386))

## [3.0.1] - 2026-11-09

### Documentation

- add funding information to package.json ([68f6c57](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/68f6c57cd2bad039b2dca30bbdb7dc078f8a0d15))

### Chores

- update dependencies in package.json ([7e67e2e](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/7e67e2e107e11103c92eae355660173b0ab19bde))

## [3.0.0] - 2026-11-08

### Breaking Changes

- use the renamed tilesets (closes #35) ([fda290c](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/fda290cea959a3827018c390c1e735f753486a6f))

### Features

- find tilesets by name in /tiles/index.json (closes #36) ([10bb25b](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/10bb25bb5bb3643ee85b9ad80fd5f19e2ac8e3d6))

### Documentation

- remove a stray table copy and list landcover among the sources options ([327320e](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/327320e26b71d64171657b12dd8dd126697d0c14))

### Chores

- update dependencies in package.json ([28f2153](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/28f215375eeb94b5d9bbb4a898e194e128d2baee))

## [2.6.0] - 2026-11-03

### Features

- add a Land cover switch to the Layers section ([474e49f](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/474e49f263e21876fe69a5e40ac53ae143541b69))

### Bug Fixes

- treat a land cover tileset as one of unknown schema, which @versatiles/style 8 names and the styler crashed on ([dd447fe](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/dd447feac9f2cc02aa16089a47fde42a6786ed25))
- draw the land cover from the server's landcover-vectors tileset, which @versatiles/style 8 no longer finds in osm ([c677dd8](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/c677dd8cb479fbf707ceeab9aca0dba28bcf7139))
- **inspect:** put a land cover fill in the group of the fill it copies ([32e9bef](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/32e9befe001cd8fb787bf6ed979dc6a50e685fa7))

### Documentation

- list the landcover-vectors tileset among the server requirements ([7e13ad4](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/7e13ad46ac80c94d87e9f9e38a5a9e41931c8137))

### Chores

- update devDependencies to latest versions ([3564aea](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/3564aea105ddc627702301ba76e1f736d479c7e2))
- update dependencies to latest versions ([5a51477](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/5a51477d8d063a7b2f059aba8c553b3d580ef3be))

## [2.5.1] - 2026-10-30

### Build System

- **deps-dev:** bump markdown-it ([893f797](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/893f79786a17d9102efd1361c852f6ade27302a1))

### Chores

- update dependencies in package.json ([c8c2525](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/c8c2525a05de4b8d25dd244110129a30ba08e494))

## [2.5.0] - 2026-10-15

### Features

- replace sun with light and drop the hillshade light-source control, for @versatiles/style's light option ([dfcd402](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/dfcd40267ab7ecbbf82a860e2212029a69c1b2e1))
- follow @versatiles/style v7's light: on by default, accent color only without it, migrate sun and hillshade.anchor from old links ([fb75124](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/fb751242a98080ab5fc118e477a7b4ac780292f4))
- follow @versatiles/style 7.0.1's fixedToScreen, the light turning with the map by default ([f39a441](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/f39a441e0ff48a321a4b6e371b2d5df2dafa9b5f))

### Tests

- update light test to handle 3D buildings and ensure correct light configuration in hash ([8bd6f56](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/8bd6f56c5f93fb233fb0adf859d9e4ebdbbd9648))

### Chores

- update dependencies to latest versions, including @versatiles/style v7.0.0 and jsdom v30.1.3 ([4e215d8](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/4e215d84146d755990442f4c3e4f99cb51c0c1b8))
- update @versatiles/style to version 7.0.1 in package.json and package-lock.json ([6569909](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/6569909dee5c21042a00c8d4ace053c0bc61d449))

## [2.4.1] - 2026-10-14

### Chores

- upgrade dependencies ([5cf545b](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/5cf545b4a0572efcbfb7db63d731451d7df9a41a))

## [2.4.0] - 2026-10-09

### Features

- support MapLibre GL JS from 5.0.0 and declare it as a peer dependency, close #31 ([335a658](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/335a6584ad9683400c348a9a51333b804f973fa6))

### Bug Fixes

- keep only the altitude workaround for MapLibre below 5.5.0, after @versatiles/style 6.4.0 ([83df58f](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/83df58f30f3cc58ce2fa45ba915e58996f920950))

### Chores

- update dependencies to latest versions in package.json and package-lock.json ([c7759b7](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/c7759b79963a1f2e95eb92d0b3748b7879a8bdeb))

## [2.3.0] - 2026-10-07

### Features

- build the vector style with the builder of the tiles' schema ([4d6bf0b](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/4d6bf0b45eaa51c7d910287418b1315355792a1d))
- offer OpenFreeMap tiles and Mapterhorn elevation behind `externalSources` ([034114b](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/034114bc35cfc14516e3ddb2c085973e241e59c2))
- offer Protomaps tiles from a PMTiles archive, registered through `addProtocol` ([61811b0](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/61811b08dd7ebb827a74c2738ffc757480cc42ea))
- show the state of every tile source, and offer custom sources ([429ae82](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/429ae826caeda1941a2ea08a430f0e30827efc1b))
- keep the tile sources in share links, exported styles and code snippets ([fd17899](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/fd17899d2c6bcee474c14497a9b19d52482d2dd5))
- let a page name the tilesets its server has under other names ([d2d68e2](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/d2d68e2f0a7175e1130f1646fef89cbbb0bbf2a7))

### Code Refactoring

- load tiles and assets from a source config instead of one origin ([0dc6647](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/0dc664766f04df1a2e92099003f4a3e60dd40995))

### Chores

- use the inlineSources fix of @versatiles/style, and refuse to release with a linked dependency ([e8e7712](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/e8e7712d0dcf6b65092f98c48580535f3a11fb76))
- update @versatiles/style to version 6.3.1 ([9333742](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/9333742d62d24e2c8631cf74017cda9cff2dc768))
- add the repository URL to package.json ([0d6f31b](https://github.com/versatiles-org/maplibre-versatiles-styler/commit/0d6f31b09ff6c248eb2ab375f7e2ab0031990e2c))

## [2.2.0] - 2026-10-07

### Features

- raise max label spacing to 1000%
- fold tree rows with a rotating chevron
- open the color picker from an edit button next to the color text
- add tooltip hints for color and layer settings with interactive behavior

### Bug Fixes

- shorten the sky blend labels so they fit on one line
- support the place label topics capitals, statecapitals and towns of @versatiles/style 6.3

### Documentation

- correct and extend the row hints; explain how to tilt the map
- add hints to the sky, sun, label and satellite rows; keep nested color rows on one line

### Tests

- check that every option of @versatiles/style has a control or is ignored on purpose
- expect the new place label topics in the "Apply to" picker
- expect the new place label topics; always start a fresh dev server for e2e

### Chores

- update dependencies for @versatiles/style, maplibre-gl, and svelte

## [2.1.0] - 2026-10-06

### Features

- support line styles (opacity, dashed, width) on border and path layer groups
- choose the base style in a picker with swatch cards instead of the theme table

### Bug Fixes

- adjust width of color input field for better layout
- ask isDarkPalette whether a theme is dark, so fnord gets the dark panel and column
- unlink local versatiles-style

### Documentation

- describe lookalike themes, the theme picker and line styles; update bundle size and graphs

### Tests

- derive the expected theme list from osm.palettes in e2e

### Chores

- update dependencies in package.json

## [2.0.3] - 2026-10-03

### Bug Fixes

- add ignore rule for typescript dependency in dependabot configuration
- update overlay types from ResolvedOsmOverlay to ResolvedSatelliteOverlay

### Build System

- **deps-dev:** bump markdown-it

### Chores

- update devDependencies to latest versions
- update @versatiles/release-tool to v2.19.1 and @versatiles/style to v6.1.1
- update brace-expansion to v5.0.12 and markdown-it to v14.3.2 in package-lock.json

## [2.0.2] - 2026-09-27

### Bug Fixes

- update font selection in layout tests to use 'Noto Sans'
- attribute inspector colors by rebuilding the style per key

### Chores

- update dependencies in package.json

## [2.0.1] - 2026-09-20

### Features

- enhance release workflow with cross-browser E2E testing and improved Playwright report handling

### Bug Fixes

- update demo files to use correct paths for assets and ensure compatibility with GitHub Pages
- update release workflow to improve E2E testing setup and permissions
- update dependencies for @versatiles/style and vite-plugin-dts to latest versions
- update @versatiles/release-tool to version 2.16.0

### Chores

- Add bundle composition section to README and generate SVG treemap

## [2.0.0] - 2026-09-19

### Breaking Changes

- port styler core to @versatiles/style v6

### Features

- v6 parity for the style list, colors and labels; update e2e tests
- font section as a per-group and per-topic tree
- layer visibility, label spacing and tilt, terrain and hillshade details
- map options and the full satellite overlay
- update sun configuration to include color and intensity in state management
- implement dynamic container background color based on selected style
- apply style changes with MapLibre's style diff
- implement theme selection table with light and dark variants
- add gamma and contrast sliders with logarithmic support and step adjustments
- implement editable value input for sliders with keyboard support
- implement config change detection and update reset button visibility in style panels
- enhance font selection and preview functionality
- enhance font picker with language filtering and clipboard support
- label style editor for the v6 text options
- filter the font picker by writing system
- bulk script selection and closest fonts in the font picker
- "Scripts in view" in the font picker
- remove labelLanguage function and related tests from font tree
- color row with hex field and transparency preview
- color picker with live map updates
- RGB, HSL and hex tabs in the color picker
- enhance popover behavior with resize observer and improve color picker scrolling
- add layout tests for sidebar and popups to check content overflow and visibility
- reorganize sidebar sections and enhance styling for better usability
- enhance input components and introduce InputSegmented
- implement theme swatch functionality and update config change tracking
- enhance export functionality and improve UI for style management
- enhance Playwright configuration to include Firefox and WebKit for layout and stability tests
- add tests for color rendering and interaction in the color picker component
- enhance color track styling and structure in ColorPicker component
- add 'Tile server' section to the sidebar and update overlay tests
- reorder 'Color adjustments' section in VectorStylePanel and update tests for sidebar titles
- update sidebar panel behavior and hash management for improved state handling
- add aria attributes for accessibility to the style editor toggle button
- export and import dialogs, close #19
- enhance dialog components with tab strip and toolbar support
- remove link export option and related functionality from export dialog
- enhance import functionality with diagnostics and provenance tracking
- add satellite theme support in style selection and styling
- update overlay color adjustments for improved legibility and consistency
- update to MapLibre GL JS 6, adjust imports and configurations for compatibility
- **inspector:** add feature inspection capabilities to the map
- refactor import dialog and inspector integration for improved usability
- add import and export buttons with icons to the toolbar for enhanced functionality
- **inspector:** enhance feature property listing and sorting in the inspector
- **e2e:** enhance layout tests with unrouteAll to handle mid-request failures chore(playwright): adjust worker count and reporter settings for CI optimization
- add documentation generation for dependency graph
- enable WebGL support in Firefox configuration for CI environment
- enhance E2E testing by adding cross-browser support for Firefox and WebKit
- add functions to ensure UI elements have settled before interaction in color picker and layout tests
- improve popover handling by ensuring visibility before interaction in color and font pickers

### Bug Fixes

- standardize percentage formatting and improve color picker styles
- adjust layout properties for better responsiveness and add maxHeight option to popover
- update testMatch patterns for Firefox and WebKit to include paint tests
- no style diff against a style that is still loading
- adjust inline code styling to prevent indentation issues
- improve CI workflow by adding dependency on test job and set max failures for Playwright
- update ESLint ignore patterns to align with .gitignore and improve linting accuracy

### Performance Improvements

- instant paint changes and no style validation while editing

### Code Refactoring

- nest the control styles by element
- group src/lib by topic

### Documentation

- update README for v2 (themes, options, server requirements, URL hash, upgrade notes)

### Tests

- add stability tests to ensure panel layout remains unchanged on setting changes

### Build System

- **deps:** bump fast-uri in the security group across 1 directory
- **deps:** link @versatiles/style v6 from local checkout

### Chores

- update devDependencies to latest versions
- update dependencies in package.json
- remove husky configuration and dependencies
- update @versatiles/style dependency to version 6.0.0
- update @versatiles/release-tool to version 2.15.0

### Styles

- fix logo CSS by nesting img styles
- put the pane's rows on one inset

### Other Changes

- Refactor color model and picker to support multiple color spaces

## [1.4.0] - 2026-08-22

### Features

- implement landcover detection and related tests

### Bug Fixes

- update funding information to reflect new organization details
- improve getMapStyle function to handle style loading more reliably

### Build System

- **deps:** bump actions/setup-node from 6 to 7 in the action group

### Chores

- add security update groups for GitHub Actions and npm in dependabot configuration
- update devDependencies to latest versions

## [1.3.2] - 2026-07-08

### Bug Fixes

- implement landcover fix and integrate into style processing ... as a temporary solution!

### Build System

- **deps-dev:** bump the npm group with 12 updates
- **deps:** bump the action group with 2 updates
- **deps-dev:** bump the npm group with 16 updates

### Chores

- update devDependencies to latest versions

## [1.3.1] - 2026-05-24

### Features

- add @microsoft/api-extractor as a dev dependency and update vite config for bundle types

## [1.3.0] - 2026-05-24

### Features

- add ScaleOptions component for text and icon scaling
- add textScale and iconScale options to SatelliteOptions component
- add ElevationOptions component and support for terrain and hillshade in satellite options
- refactor input components to use InputRow for consistent layout and behavior
- add unit support to InputNumber and update related components for consistent display
- implement new input components and refactor existing options for improved styling and functionality
- add RasterOptions and OverlayOptions components for enhanced satellite styling
- enhance SidebarSection with descriptions for better context and usability
- add disabled state to input components for improved usability
- add reset functionality to SidebarSection and enhance styling for improved usability
- enhance styling and layout of maplibregl components for improved usability
- add test for Rotate Hue functionality and verify canvas repainting

### Bug Fixes

- ensure default recolor options are applied in VectorStylePanel and Styler
- update maplibre-gl version to 5.24.0 in index.html
- ensure full style reload in renderStyle function to prevent rendering issues

### Code Refactoring

- streamline binding syntax for options in ElevationOptions and SatelliteOptions components
- update summary text selectors for consistency and clarity in tests
- simplify StylerWindow type and enhance Rotate Hue test for clarity

### Build System

- **deps-dev:** bump the npm group with 13 updates
- **deps:** bump actions/upload-pages-artifact in the action group

### Chores

- update devDependencies to latest versions

## [1.2.1] - 2026-04-05

### Features

- integrate svelte-check for improved type checking in development

### Code Refactoring

- improve hash configuration handling and enhance utility functions
- enhance type safety for color options in ColorOptions component
- simplify getMinimalOptions function by removing unnecessary type assertions
- update return type of getMinimalOptions to improve type safety

### Tests

- add unit tests for HashManager and enhance removeRecursively tests

### Chores

- update @versatiles/style to version 5.10.2 in package.json and package-lock.json

## [1.2.0] - 2026-04-04

### Features

- add elevation option to satellite style configuration
- enhance HashManager to support configuration in URL hash
- refactor style rendering to update URL hash on changes

### Bug Fixes

- simplify binding for font selection inputs in FontOptions component
- handle undefined value in InputSelect component
- update selector waiting logic in options.spec.ts for base style

### Code Refactoring

- streamline base style setting and hash configuration handling

### Build System

- **deps-dev:** bump the npm group with 16 updates
- **deps:** bump the action group with 2 updates

### Chores

- update dependencies in package.json
- update dependencies in package.json

## [1.1.5] - 2026-03-01

### Bug Fixes

- update release and upgrade scripts for consistency
- update check script to include type checking
- update devDependencies to include @eslint/js and remove unused packages
- refactor Svelte mock implementation and update type for title variable
- update npm audit command to omit dev dependencies

### Build System

- **deps:** bump actions/upload-artifact in the action group

### Chores

- update devDependencies to latest versions

### Other Changes

- Merge branch 'main' into dependabot/github_actions/action-674967a53d
- Merge pull request #10 from versatiles-org/dependabot/github_actions/action-674967a53d

## [1.1.4] - 2026-02-15

### Bug Fixes

- update dependencies in package.json
- add *.code-workspace to .prettierignore
- update README.md with additional badges for NPM version, downloads, and GitHub workflow status
- update README.md to correct badge placements and improve visibility
- update pre-push hook and package.json scripts for improved testing workflow
- update CI workflow to use consistent script naming for test coverage and E2E tests
- update CI workflow to run unit tests instead of all tests

### Code Refactoring

- move downloadStyle and copyStyleCode functions to export
- move style configuration to style_config
- update copyStyleCode to import style dynamically and handle await for satellite styles

### Tests

- update clipboard copy tests to include import statements and await for satellite style

## [1.1.3] - 2026-02-11

### Bug Fixes

- add sourcesLoaded state and update overlay logic in Styler component

## [1.1.2] - 2026-02-10

### Bug Fixes

- update dependencies to latest versions
- refactor eslint configuration
- update default state for hasOsm and hasSatellite to false
- refactor renderStyle and getStyle functions to use async/await
- remove test for auto-switching to first available style when current becomes unavailable
- update README

## [1.1.1] - 2026-02-09

### Bug Fixes

- update @versatiles/style dependency version to ^5.9.1

## [1.1.0] - 2026-02-09

### Features

- improve tile source fetching logic
- add fetchTileSources tests for source retrieval and error handling
- add comprehensive tests for tile source discovery and style selection
- enhance satellite style selection with visual indicators

### Bug Fixes

- add CHANGELOG.md to .prettierignore
- update tar command to compress all needed files for release
- remove default open state from Satellite options sidebar
- update sidebar section title from "Select Options" to "Other options"

## [1.0.0] - 2026-02-07

### Features

- refactor and migrate Styler to Svelte components
- add end-to-end testing setup with Playwright and update CI configuration
- implement helper functions for retrieving map styles and update E2E tests to validate style changes, close #7
- add screenshot capture functionality and Playwright configuration for visual testing
- implement SidebarSection component
- replace individual color modification inputs with RecolorOptions component
- replace individual color inputs with ColorOptions component
- add FontOptions and LanguageOptions components to enhance font and language selection
- add SatelliteOptions component for enhanced satellite style configuration, close #6
- implement hash management for style and map view synchronization
- add coverage configuration for test environment in vite config

### Bug Fixes

- add hide-scrollbar class to pane
- update @versatiles/style dependency version to 5.8.4
- add explicit IDs to form elements for accessibility
- replace random input IDs with consistent UID from props for accessibility
- use untrack for reactive state initialization in Styler component
- initialize colors in currentOptions with defaults from selected style
- enhance color input styling for better appearance and usability
- update Node.js version and streamline build process for demo
- update Node.js version, enhance package exports, and adjust Svelte compiler options
- reorder entries in .prettierignore
- add @types/node dependency to package.json and package-lock.json
- add deviceScaleFactor to Firefox and Webkit configurations in Playwright setup
- adjust sidebar screenshot test to remove scroll constraints and resize viewport
- update svelte config to use recommended settings
- simplify language binding in LanguageOptions component
- refactor hash management initialization to use untrack for better reactivity
- improve precision calculation for latitude and longitude in hash generation, close #8

### Code Refactoring

- update style handling to use specific vector styles and improve type definitions

### Tests

- add end-to-end tests for color editing, export functionality, options selection, style selection, and styler component
- add unit tests for ensureStylesInjected function
- add unit tests for fetchJSON and fetchTileJSON functions
- add unit tests for HashManager functionality

### Build System

- **deps-dev:** bump the npm group with 9 updates

### Chores

- update dependencies to latest versions
- update dependencies in package.json

### Other Changes

- Merge pull request #5 from versatiles-org/dependabot/npm_and_yarn/npm-bbc15c476f

