Version 1.0 of the extension, as published, for the upgrade test.

`manifest.json` and `service/background.js` are the released files. Two things
are added so the test can run it unpacked: the add-on ID that the Mozilla store
assigned (a signed copy carries it implicitly), and `seed.html`, a blank
extension page the test uses to save rules the way the version 1 popup did.
