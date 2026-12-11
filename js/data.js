/* =========================================================
   SITE CONTENT
   Everything editable lives here: profile, projects, skills,
   timeline, highlights. The markup is generated from this file.
   ========================================================= */
window.SITE = {
  profile: {
    name: "Yazid Aminu",
    fullName: "Yazid Aminu",
    role: "Creative Developer",
    email: "yazidaminu498@gmail.com",
    phone: "+2348101454524",
    location: "Nigeria — working remotely",
    availability: "Open for select work",
    github: "",
    linkedin: ""
  },

  skills: [
    {
      name: "HTML",
      level: "Advanced",
      rating: 92,
      note: "Semantic, accessible structure. The bones of every page."
    },
    {
      name: "CSS",
      level: "Advanced",
      rating: 88,
      note: "Responsive systems, grid, flexbox and motion that earns its place."
    },
    {
      name: "JavaScript",
      level: "Advanced",
      rating: 85,
      note: "DOM logic, game engines, filters and interfaces that respond."
    },
    {
      name: "TypeScript",
      level: "Advanced",
      rating: 80,
      note: "Typed JavaScript at scale. Catches bugs before they ship."
    },
    {
      name: "Java",
      level: "Foundation",
      rating: 58,
      note: "Core programming concepts and object-oriented thinking."
    }
  ],

  projects: [
    {
      id: "ichess",
      index: "01",
      name: "MI Chess",
      subtitle: "Playable chess · tactics trainer",
      type: "Game",
      featured: true,
      cover: "assets/shot-ichess.webp",
      desc: "A real chess engine you can actually play. Piece movement with full validation — castling, en passant, pawn promotion — plus a tactics trainer with checkmate-in-one puzzles and a move-history panel. Built entirely in vanilla JavaScript.",
      tech: ["HTML", "CSS", "JavaScript"],
      meta: "Game engine · puzzles · move history",
      url: "projects/ichess/index.html",
      pages: [
        ["Play", "projects/ichess/index.html"],
        ["Puzzles", "projects/ichess/puzzles.html"],
        ["Login", "projects/ichess/index.html"]
      ]
    },
    {
      id: "shoplite",
      index: "02",
      name: "ShopLite Admin",
      subtitle: "Ecommerce admin dashboard",
      type: "Dashboard",
      featured: true,
      cover: "assets/shot-shoplite.webp",
      desc: "A full admin dashboard for ecommerce: orders, products, customers, analytics with charts. Real data persistence, filtering, pagination, and modal workflows. Built with vanilla JS and Chart.js.",
      tech: ["HTML", "CSS", "JavaScript", "Chart.js"],
      meta: "Orders · Products · Customers · Analytics",
      url: "projects/shoplite/index.html",
      pages: [
        ["Dashboard", "projects/shoplite/index.html"],
        ["Orders", "projects/shoplite/orders.html"],
        ["Products", "projects/shoplite/products.html"],
        ["Customers", "projects/shoplite/customers.html"]
      ]
    },
    {
      id: "funiro",
      index: "03",
      name: "Funiro",
      subtitle: "Furniture storefront",
      type: "Online store",
      featured: true,
      cover: "assets/shot-funiro.webp",
      desc: "A furniture storefront with a cinematic hero, product filters, an add-to-bag counter, an editorial journal section and a newsletter signup — fully responsive down to mobile.",
      tech: ["HTML", "CSS", "JavaScript"],
      meta: "Storefront · filters · cart",
      url: "projects/funiro/index.html",
      pages: []
    },
    {
      id: "cryptex",
      index: "04",
      name: "Cryptex",
      subtitle: "Crypto sales dashboard",
      type: "Dashboard",
      featured: true,
      cover: "assets/shot-cryptex.webp",
      desc: "A crypto sales dashboard with five switchable views, a chart that toggles between 7 days, 30 days and 12 months, a live transactions table and a CSV report export.",
      tech: ["HTML", "CSS", "JavaScript"],
      meta: "5 views · live charts · CSV",
      url: "projects/cryptex/index.html",
      pages: [
        ["Dashboard", "projects/cryptex/index.html"],
        ["Transactions", "projects/cryptex/index.html"],
        ["Markets", "projects/cryptex/index.html"],
        ["Analytics", "projects/cryptex/index.html"],
        ["Settings", "projects/cryptex/index.html"]
      ]
    },
    {
      id: "tactical-rpg",
      index: "05",
      name: "Tactical RPG",
      subtitle: "LÖVE2D game in development",
      type: "Game",
      featured: true,
      cover: "assets/shot-ichess.webp",
      desc: "My first commercial game — a tactical RPG with procedural generation, custom ECS architecture, and a narrative system. Built with LÖVE2D and pure Lua. Currently in active development.",
      tech: ["Lua", "LÖVE2D", "ECS", "Procedural Gen"],
      meta: "Tactical RPG · ECS · ProcGen · Lua",
      url: "#",
      pages: []
    }
  ],

  highlights: [
    { value: "05", label: "Projects shipped" },
    { value: "06", label: "Pages in Cryptex" },
    { value: "02", label: "Online stores built" },
    { value: "100%", label: "Responsive by default" }
  ],

  principles: ["Structure", "Restraint", "Motion", "Clarity"]
};
