# -*- coding: utf-8 -*-
"""Site copy. Plain data; build.py turns it into pages."""

# Kinds of software we build. Each is a section of /build with its own live demo.
KINDS = [
    {
        "slug": "apps",
        "title": "Apps for your phone and the web",
        "label": "apps",
        "short": "An app built around an idea you can't find in the App Store, for one person, a household, a group, or a team",
        "body": "Some ideas need their own app, whether it's a way to log something, plan something, or share something with the people involved. We design and build it end to end, from the first sketch to an app people can install, and we keep the scope tied to what the app actually has to do.",
        "viz": "endpaper",
        "who": "people",
    },
    {
        "slug": "tools",
        "title": "Tools that follow your rules",
        "label": "tools",
        "short": "Builders, calculators, and planners that know your rules, so choices that can't work together never get made",
        "body": "When something has options that depend on each other, a generic form lets people pick combinations that can't work. We build tools that know the rules, explain why a choice isn't available, and produce a clean result, whether that's an order, a plan, or a parts list.",
        "viz": "configurator",
        "who": "you",
    },
    {
        "slug": "trackers",
        "title": "Trackers and shared boards",
        "label": "trackers",
        "short": "Shared lists, trackers, and boards that replace the spreadsheet everyone edits",
        "body": "A shared spreadsheet works until three people edit it at once and no one knows what changed. We turn it into software with clear owners, a record of who did what, and a view that shows where everything stands without asking around.",
        "viz": "board",
        "who": "groups",
    },
    {
        "slug": "connections",
        "title": "Connections between the services you use",
        "label": "connections",
        "short": "Getting the apps and services you already use to talk to each other, so no one copies things by hand",
        "body": "If part of your routine is copying information from one app into another, that's a connection waiting to be built. We connect the services you already use through whatever they support, and when something fails, it lands somewhere a person will see it instead of disappearing.",
        "viz": "pipeline",
        "who": "teams",
    },
]

# Who the hero sentence is for. Deliberately not businesses in particular.
WHO = [
    ("people", "people with an idea", "An idea you've described to friends for years and still can't find in the App Store"),
    ("households", "households", "A shared list, log, or calendar that works the way your household actually does"),
    ("groups", "groups and clubs", "Clubs, leagues, and crews that run on a group chat and a spreadsheet"),
    ("teams", "small teams", "A few people sharing one spreadsheet, with no one sure what changed last"),
    ("you", "you", "Just you, with a routine no existing app quite fits"),
]

PRODUCTS = [
    {
        "slug": "endpaper",
        "name": "Endpaper",
        "app_category": "LifestyleApplication",
        "llms": "A shared household reading log with per-reader shortlists, Libby availability, and an MCP connector for your own AI assistant, live at https://myendpaper.com",
        "summary": "A household reading log with Libby availability, a feed of what the people you follow are reading, and a connector for your own AI assistant",
        "description": "A shared household reading log with separate reader profiles, Libby availability for ebooks and audiobooks, and a connector for your own AI assistant.",
        "intro": "Endpaper is a shared household reading log. Everyone in the house gets their own profile, reading log, and shortlist of what to read next, and every book shows whether it's available from the library on Libby as an ebook or an audiobook. Readers can follow each other to see what people are reading and what they thought of it, and each reader can connect their own AI assistant over MCP to log books, check the library, and manage their lists in conversation.",
        "status": "Live at myendpaper.com",
        "link": "https://myendpaper.com",
        "viz": "endpaper",
        "images": [],
        "notes": [
            ("One household, separate readers",
             "A household shares one account, and each reader keeps their own log, verdicts, and notes. A teenager's fantasy streak doesn't bend a parent's recommendations."),
            ("Library availability built in",
             "Every book shows whether your Libby library has it as an ebook or an audiobook, and how long the wait is, so a recommendation is something you can actually start reading."),
            ("Recommendations without guesswork",
             "The shortlist scores each candidate on authors the reader loved or liked, the next book in a series they finished, books someone in the household recommended, and what's already on their want list, and every pick shows the reasons behind it. Authors of books they hated are left off entirely, and no language model is involved."),
            ("Bring your own AI",
             "An MCP endpoint lets a reader connect their own AI assistant to their log, so it can add books, look up availability, and talk recommendations without Endpaper paying for or storing those conversations."),
            ("Social, but private by default",
             "Profiles are private unless a reader makes them public. Follows are one-way, private profiles approve follow requests, and the activity feed switches between everyone and the people you follow."),
            ("Simple to join",
             "Signing up takes an email address and a one-time code, with no passwords to manage, and every change merged to the main branch deploys to the live app automatically."),
        ],
        "bridge_title": "What it shows",
        "bridge": "Endpaper is a small, complete product: separate people inside a shared account, data from an outside service shown where a decision gets made, rules applied the same way every time, and an interface plain enough for someone who will never read the documentation. Those are the same qualities any app we build for you needs.",
    },
    {
        "slug": "awayfold",
        "name": "Awayfold",
        "app_category": "TravelApplication",
        "llms": "Turns scattered bookings into one shared trip plan, and keeps evidence, expenses, and claim preparation together when a trip goes wrong",
        "summary": "A shared trip plan that helps when the trip goes wrong",
        "description": "Awayfold turns scattered bookings into one shared trip plan, and helps you handle disruptions with evidence, expenses, and claim preparation kept together.",
        "intro": "Awayfold turns scattered bookings into a clear trip plan. Import booking screenshots or forwarded confirmations, organize each day, and share a readable plan. When plans unravel, it keeps the evidence, expenses, contacts, and claim preparation in one place.",
        "status": "Live product, shown here with a fictional trip",
        "images": [
            ("awayfold.webp", "Awayfold’s start screen."),
            ("awayfold-plan.webp", "A fictional trip in Awayfold’s shared-plan view, organized by day with travel, hotel, and activity details."),
            ("awayfold-help.webp", "Awayfold’s disruption help view."),
        ],
        "notes": [
            ("Works without a connection",
             "An installable web app keeps saved plans, disruption guides, evidence, drafts, and exports available offline. Reading new screenshots and syncing accounts need a connection."),
            ("Messy input, deliberate changes",
             "AI extraction turns screenshots and forwarded email into editable booking candidates, normalizing dates conservatively. Reviewed email imports commit together, and a replayed message can't add the same booking twice."),
            ("Work that survives reconnecting",
             "Local records and attachments live on the device; account data lives in PostgreSQL. A durable upload queue carries local changes forward. Conflicting edits keep both versions for review, and evidence originals keep SHA-256 hashes."),
            ("Exports with a privacy boundary",
             "Shareable PDF and printable documents use an explicit set of public fields. Private booking references and case evidence stay out. Private backups and claim packages are separate jobs."),
        ],
        "bridge_title": "What it shows",
        "bridge": "Plenty of apps have to work with a weak signal and messy input. Awayfold shows the engineering that takes, which is keeping work safe on the device, turning screenshots and forwarded email into records someone can review, reconciling changes without losing any, and handing the next person a clean document.",
    },
    {
        "slug": "summers-end",
        "name": "Summer's End",
        "app_category": "GameApplication",
        "os": "iOS, Android",
        "llms": "A cozy life sim for iPhone and Android, in development, with farming, fishing, and a town of seventeen neighbors who keep their own routines through a full year",
        "summary": "A cozy farming and town-life game for the phone, set over one year in a town where there's never time for everything",
        "description": "Summer's End is a cozy life sim for iPhone and Android, in development, with farming, fishing, and neighbors who keep their own routines through a full year.",
        "intro": "Summer's End is a cozy life sim for the phone. You farm, fish, cook, look after animals, and decorate a farmhouse through a full year that starts in autumn, in a town where seventeen neighbors keep their own routines and gather for the Saturday market, Sunday dinner, and Friday music. Walking around costs nothing, but a long conversation takes part of the day, so there is never time for everything, and the year ends up shaped by where you chose to spend it. Underneath the routine is a quieter story about memory and the people who share it with you.",
        "status": "In development for iPhone and Android",
        "image_size": (1800, 855),
        "images": [
            ("summers-end.webp", "The title screen of Summer’s End, with three saved towns shown as folded maps."),
            ("summers-end-town.webp", "The player standing with a neighbor outside her cottage on an autumn morning in Summer’s End, with touch controls in the corners."),
            ("summers-end-talk.webp", "A conversation in Summer’s End, with a neighbor’s greeting in a wide box and a list of replies to choose from."),
        ],
        "card": ("summers-end-card.webp", "The player and a neighbor outside her cottage on an autumn morning in Summer’s End."),
        "notes": [
            ("A native game for the phone",
             "Summer's End is built in the Godot engine and exported as a native app for iPhone and Android. The controls are designed for touch first, with a thumb circle for walking and large buttons for everything else, and the layout is checked on several screen sizes, pixel densities, and camera cutouts. There is no account, nothing online, and no ads or purchases, and the Android build asks for no permissions."),
            ("Pixel art in a lit 3D town",
             "Characters and objects are pixel art standing in a 3D town with real light and shadow. The palette changes with the season, dusk, rain, and going indoors, and a shallow depth of field keeps the focus on your character."),
            ("A town with its own schedule",
             "All seventeen residents follow authored weekly routines and have six conversation topics each, with follow-up questions that depend on your first answer and later callbacks to it. Nothing is generated while you play, and the game saves exactly which answers you gave."),
            ("Time is the budget",
             "Each day holds twelve actions. Walking is free and a greeting costs nothing, while staying for a longer conversation takes one or two of them, so an afternoon with a neighbor and an afternoon in the field are a real choice."),
            ("Music that follows the town",
             "The score is prerecorded in separate parts that fade in and out with where you are and who is nearby. Every part plays against one shared clock, so a melody that joins late still lands on the beat."),
            ("Saves that survive updates",
             "Sleeping saves the day to one of three slots. The save format is versioned and every new field comes with a migration, and saves from earlier builds are kept as test fixtures, so a town started on an old version still loads after an update. The automated tests run more than 50,000 checks, including a full year played from the first morning to the ending."),
        ],
        "bridge_title": "What it shows",
        "bridge": "A game needs the same things as any app we build for you, in larger amounts. Summer's End has to feel right under a thumb on a small screen, keep a year of someone's progress safe through every update, and stay consistent across a long list of rules about time, weather, and who is where. Getting there took touch-first design, a save format built to change, and automated tests that play the whole year through.",
    },
]

# Interactive demos. `about` is the server-rendered "About this demo" text (80 to 150 words);
# `summary` is the one-line description used in llms.txt and JSON-LD. `path` + `anchor` is
# where the demo lives on the site.
DEMOS = [
    {
        "key": "story", "name": "One idea, start to finish", "path": "/", "anchor": "build-story",
        "summary": "Follows one app idea through talking it through, sketching, a first version, real use, launch, and keeping it current",
        "about": "This scroll-driven walkthrough follows one idea, an app for a pickup soccer league, through six steps. Talk it through captures the rules first, such as twelve players in one group chat and field costs split between whoever actually plays. Sketch agrees on four screens before anything is built. First version puts a working schedule in people's hands. Use it for real turns feedback into changes, like a Friday reminder for anyone still marked as maybe. Launch ships the app with an invite for every player. Keep it current covers what happens after launch, from a new season at a new field to testing each phone update, under a software maintenance plan or with a clean handoff.",
    },
    {
        "key": "endpaper", "name": "Endpaper sample household", "path": "/apps/endpaper", "anchor": "demo",
        "summary": "Rebuilds a reader's shortlist from Endpaper's scoring rules when they finish a book, and drops every book by an author they hated",
        "about": "This is a working sample of Endpaper with an invented household of three readers, Jake, Kristy, and Grandpa Lou. Each reader has their own log, and marking the current book finished with a verdict rebuilds their shortlist. The scoring follows Endpaper's real rules: an author the reader loved adds 10 points, a liked author adds 2, the next book in a series they finished adds 8, a household recommendation adds 4, a want-list book adds 3, and a shared theme adds 1, while books by an author they hated are dropped entirely. Each pick shows its reasons along with its Libby ebook and audiobook availability. The other tabs show a feed from followed readers and an AI assistant, connected over MCP, logging books and checking the library.",
    },
    {
        "key": "configurator", "name": "Keyboard builder", "path": "/build", "anchor": "tools",
        "summary": "Blocks a wood case on the full-size layout, a volume knob on the 60% layout, and wireless in an aluminum case, so only builds that work reach the order",
        "about": "This keyboard builder prices a custom keyboard from three choices: layout, case, and add-ons. Every change is checked against the rules before it reaches the order. The wood case only comes in the 60% and 75% layouts, the volume knob needs the 75% or full-size layout, and wireless needs the plastic or wood case because aluminum blocks the signal, so those options are blocked with the reason shown, and anything that stops fitting after a change comes off the build with an explanation. Price, shipping time, and the size of the parts list update with each choice. The same approach works for anything with options that depend on each other, so people can only choose combinations that actually work.",
    },
    {
        "key": "board", "name": "Shared board", "path": "/build", "anchor": "trackers",
        "summary": "Moves tasks from to do to done with an owner on every card, replacing the shared spreadsheet or group chat where they usually live",
        "about": "This shared board has four columns, To do, Doing, Waiting, and Done, holding the kind of things a group keeps track of, such as booking a campsite, fixing a bug in a club app, ordering league jerseys, and picking the next book for a book club. Each card shows the task, the project it belongs to, and the initials of the person who has it. Cards can be dragged between columns or tapped to move to the next stage, and new tasks arrive in To do as older finished ones clear out of Done. It stands in for the shared spreadsheet or group chat where this usually lives, so anyone can see where things stand and who has them without asking around.",
    },
    {
        "key": "pipeline", "name": "Connections", "path": "/build", "anchor": "connections",
        "summary": "Routes sign-up form entries through a check to a spreadsheet, a calendar, and email, and sends failures to an exceptions queue that retries them",
        "about": "This demo follows entries from a sign-up form through a check that applies the rules and cleans up the data, then on to a Google Sheets spreadsheet, a calendar, and a confirmation email. A counter shows how many entries moved and confirms that none were copied by hand. Turning off the calendar connection sends entries bound for it to an exceptions queue instead of letting them fail quietly, and once the connection is back, they are retried and cleared. It shows the rule behind a dependable connection, which is that a failure lands somewhere a person will see it and gets retried safely, so nothing disappears between one service and the next.",
    },
]
DEMO = {d["key"]: d for d in DEMOS}
