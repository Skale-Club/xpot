# Xpot store listing

The EN-US, PT-BR, and ES-419 listings were saved in Play Console and their translated copy was read back. Portuguese and Spanish inherit the five phone screenshots, store icon, and English feature graphic. The Business category and store contact (`support@xpot.place` and `https://xpot.place`) are published. Play Console shows the inherited trader status as **Yes** and saved the terms URL `https://xpot.place/terms`. The production release is prepared and awaits submission.

Run `node android/store-listing/render-assets.mjs` from the repository root to regenerate the opaque 512×512 PNG store icon and 1024×500 feature graphics using the existing Xpot mark. The saved English listing marks only the feature graphic as AI-assisted. The existing icon and screenshots carry no AI label.

The five 525×933 JPEGs in [`screenshots/`](screenshots) show the actual local app with fictional demo data in a phone viewport. They cover Visits home, Sales, Customers, Tags home, and Pieces.

IARC and the Advertising ID declaration are saved. The production draft has release notes in all three locales, with Brazil and the United States targeted. Data safety Preview has usage answers for all 19 declared types and the form is saved as a draft. Reviewer sign-in details and target audience are required before final save. Internal testing is active for one owner account. Installed-device acceptance and production submission remain pending. [Release guide](../../docs/google-play.md).

Reference: [Create and set up your app](https://support.google.com/googleplay/android-developer/answer/9859152?hl=en).
