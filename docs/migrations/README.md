# REST API migration history

The original import copied REST dog records into Firestore under their numeric IDs and converted page ordering rows into ordered dog ID arrays. A later one-time conversion assigned generated document IDs and rewrote page and parent references. Image migrations subsequently moved files and added card and detail variants. These operations describe different points in the site's history.

The original import instructions are [preserved in Git](https://github.com/jareddjenkins/aspenleafshelties.com/blob/701e3e06dfeafb2aaac792da2b13ae6fe6f007d8/README.md#firestore-import). The [original plan](original-firestore-plan.md) and [REST schema snapshot](aspenleafapi.swagger.v1.json) document that source format.

The importer checks for existing dogs, pages, litters, and migration metadata before writing. It requires a fresh target because replaying the import on migrated records would recreate numeric IDs and replace current page ordering. Restarting the old ID conversion after a partial run can allocate another set of IDs. Use the [emulator seed](../../README.md#local-testing) for local resets. Recovery of current data requires a Firestore backup and the corresponding stored media with their existing IDs and paths.
