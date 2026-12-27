# Javagar Orbit
Run python -m http.server 8080 here and open http://localhost:8080/.
The standalone HTML supplied separately works directly without a server.
The source uses the original portfolio files, with the project data in the project-data JSON script in index.html and the profile in pub/about.md.

Drag to set spin direction. Wheel or trackpad scrolling adds momentum. Space pauses or resumes idle rotation when the stage has focus. The control inside List pauses or resumes the orbit. With reduced motion enabled the page starts paused and Play opts in. Selection turns the sphere along the shortest arc, then holds without requesting frames. Space, background clicks, drag or scrolling release the hold. Opposite wheel directions produce opposite spin. Use / to open the searchable list, left/right to step between projects and Escape to close. Live demo tags indicate a URL is configured. Only projects marked embed load an iframe. Hardware access can require opening the demo directly.

On each Pages build the included workflow fetches public repository push dates into dist/index.html. It keeps previous dates on API failure. Activity affects the inner gold outline and brightness, with a 75-day half-life. TOTP has no linked repository. No automatic trigger on pushes to other repositories. Manual local refresh with Node 20+ is available via node scripts/refresh-activity.mjs.

Keyboard navigation
- Type a letter or digit outside the search field to jump to a project. Repeat to cycle through matching titles, starting with prefix matches. List uses the current filters.
- Shift+L toggles List outside text fields. [ and ] go to the previous or next item. Space toggles automatic rotation on the sphere.
- Move the mouse across the sphere to steer. The edges have more influence than the centre. Selecting a node follows the shortest arc and holds the chosen project in front.
- Use the arrow keys on the orbit to cycle through the projects and About Me. Enter opens the selected node.
- Press / to search. Down selects the first match, Up selects the last, and Enter in search opens the first result.
- In the project list use the arrows to follow the grid. Home and End jump to the first and last projects. Tab reaches filters. Left and Right move between filters, and Enter applies one.
- In details use Left and Right for the previous and next project. Escape closes the current view.
