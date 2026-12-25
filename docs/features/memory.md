# Memory

Viewed, hidden and shortlisted hotels, recent searches and settings are kept in `chrome.storage.local`. Nothing leaves the browser.

Each hotel fact has its own key, such as `hidden:at/example`, so two open tabs cannot overwrite each other. Views older than 180 days are removed when Chrome starts.
