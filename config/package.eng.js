{
    "name": "Behavior Insight Cockpit",
    "category": ["/custom/"],
    "system": {
        "lang": "eng",
        "env": "all",
        "inside": false
    },
    "description": "A full-featured dashboard built on mdd midtables of the Behavior Awareness System: traffic and duration ranking, flow trend, domain and HTTP protocol analysis, web behavior, terminal access, risk terminals and user profile. Supports JSON import, view generation and schema inspection.",
    "author": "cus_insight team",
    "size": "180K",
    "last_modify": "2026-12-15 16:43:05",
    "logo": "./img/logo.png",
    "background": "./img/app_bg.jpg",
    "color": "#3b82f6",
    "bbs_href": "",
    "preview": [
        "./img/preview-1.png",
        "./img/preview-2.png",
        "./img/preview-3.png"
    ],
    "history": [],
    "update_log": [
        "20261215-V3: fix user display-name reverse lookup falling back to the username; show users as username(display name), matching the log center",
        "20261215-V3: rename the user-dimension traffic ranking column from Name to User",
        "20261215-V2: redesign UI with the Plan A Azure Light theme: grouped sidebar navigation, soft rounded cards, KPI icon cards, segmented controls, polished tables/charts and mobile drawer support",
        "20261215-V2: add hover crosshair and value tooltips to line charts (and tooltips to bar charts), fixing missing hover values",
        "20261215-V2: add a 24-hour flow trend chart to the overview page and horizontal scroll containers for tables",
        "20261215-V2: replace internal table/API English identifiers in the UI with Chinese descriptions, add a live local clock in the top bar, and format trend chart time labels as HH:MM",
        "20261215-V1: fix binary (int64set) midtable fields read as zero or huge numbers; extract with get_int64set before aggregating and output with outer i()",
        "20261215-V1: fix distinct_count binary integers showing as zero or garbled user counts",
        "20261215-V1: query risk_term instead of risk_report for the risk terminal ranking",
        "20261215-V1: reverse user display names using the short username instead of the full org path",
        "20261215-V1: aggregate terminal/share counts in SQL, remove PHP binary decoding, and fix duplicated group names",
        "20261022-v2: fill 288/24/6 trend buckets for 5min/1hour/4hour and fix time_slice decoding",
        "20261022-v2: aggregate terminal/share counts in PHP, fix binary counts shown as zero, and show readable PC/Android/iOS labels",
        "20261022-v2: add unique ids and dedicated div wrappers to page modules and content",
        "20261022-v1: show traffic chart values in readable B/KB/MB/GB/TB units",
        "20261022-v1: compute total traffic as upload plus download for consistent overview and rankings",
        "20261022-v6: fix traffic, trend and profile totals truncated to 2GB on 32-bit PHP",
        "20261022-v6: add column sorting, linked filters, pagination and page-size switching",
        "20261021-v5: fix api.sql@custom arguments so queries return rows instead of only an mdd path",
        "20261021-v5: use risk_report instead of the missing risk_term table and convert count with i()",
        "20261021-v5: fix terminal/share aggregation and empty schema columns",
        "20261021-v4: fix \"not found ... in select fields\" by grouping on SELECT aliases in ranking endpoints",
        "20261021-v3: fix HTTP 500 caused by */ ending a block comment early in common.php",
        "20261021-v2: fix SQL root path, duplicate include guard and API error response"
    ]
}
