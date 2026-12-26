import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Search,
  ExternalLink,
  Pencil,
  Trash2,
  X,
  LayoutGrid,
  BriefcaseBusiness,
  Building2,
  Compass,
  Bot,
  BookOpen,
  GraduationCap,
  Users,
  Globe,
  Bookmark,
  Moon,
  Sun,
  Download,
  Upload,
  ArrowDownAZ,
  ImagePlus,
  Heart,
} from "lucide-react";
import "./App.css";

const categories = [
  { name: "All", icon: LayoutGrid },
  { name: "Favorites", icon: Heart },
  { name: "Work", icon: BriefcaseBusiness },
  { name: "AI", icon: Bot },
  { name: "Course", icon: BookOpen },
  { name: "Education", icon: GraduationCap },
  { name: "Social", icon: Users },
  { name: "Business", icon: Building2 },
  { name: "Job", icon: BriefcaseBusiness },
  { name: "Explore", icon: Compass },
];

const initialWebsites = [];

function getWebsiteIcon(url) {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  } catch {
    return "";
  }
}

function normalizeUrl(value) {
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function App() {
  const [websites, setWebsites] = useState(() => {
    try {
      const saved = localStorage.getItem("web-station-websites");
      return saved ? JSON.parse(saved) : initialWebsites;
    } catch {
      return initialWebsites;
    }
  });

  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingWebsite, setEditingWebsite] = useState(null);
  const [darkMode, setDarkMode] = useState(true);
  const [sortBy, setSortBy] = useState("newest");
  const importInputRef = useRef(null);

  useEffect(() => {
    localStorage.setItem("web-station-websites", JSON.stringify(websites));
  }, [websites]);

  const filteredWebsites = useMemo(() => {
    const filtered = websites.filter((website) => {
      const matchesCategory =
        activeCategory === "All"
          ? true
          : activeCategory === "Favorites"
            ? website.favorite === true
            : website.category === activeCategory;

      const searchText = search.toLowerCase();

      const matchesSearch =
        website.name.toLowerCase().includes(searchText) ||
        website.description.toLowerCase().includes(searchText) ||
        website.category.toLowerCase().includes(searchText);

      return matchesCategory && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "az":
          return a.name.localeCompare(b.name);

        case "za":
          return b.name.localeCompare(a.name);

        case "newest":
          return (b.createdAt || 0) - (a.createdAt || 0);

        default:
          return 0;
      }
    });
  }, [websites, activeCategory, search, sortBy]);

  const handleSave = (formData) => {
    if (editingWebsite) {
      setWebsites((prev) =>
        prev.map((website) =>
          website.id === editingWebsite.id
            ? {
                ...website,
                ...formData,
              }
            : website,
        ),
      );
    } else {
      setWebsites((prev) => [
        {
          ...formData,
          id: crypto.randomUUID(),
          favorite: false,
          createdAt: Date.now(),
        },
        ...prev,
      ]);
    }

    closeModal();
  };

  const handleExport = () => {
    const backupData = {
      app: "Web Station",
      version: "1.0",
      exportedAt: new Date().toISOString(),
      websites,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `web-station-backup-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;

    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".json")) {
      alert("Please select a valid JSON backup file.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const backup = JSON.parse(e.target.result);

        const importedWebsites = Array.isArray(backup)
          ? backup
          : backup.websites;

        if (
          !Array.isArray(importedWebsites) ||
          !importedWebsites.every(
            (website) =>
              website &&
              typeof website.name === "string" &&
              typeof website.url === "string" &&
              typeof website.description === "string" &&
              [
                "Work",
                "AI",
                "Course",
                "Education",
                "Social",
                "Business",
                "Job",
                "Explore",
              ].includes(website.category),
          )
        ) {
          throw new Error("Invalid backup structure");
        }

        const validWebsites = importedWebsites.map((website) => {
          const url = normalizeUrl(website.url);
          const parsedUrl = new URL(url);

          if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            throw new Error("Invalid website URL");
          }

          return {
            id: crypto.randomUUID(),
            name: website.name,
            url,
            description: website.description,
            category: website.category,
            favorite: website.favorite === true,
            logo: typeof website.logo === "string" ? website.logo : "",
            createdAt: Number(website.createdAt) || Date.now(),
          };
        });

        const confirmed = window.confirm(
          `Import ${validWebsites.length} websites? This will replace your current website collection.`,
        );

        if (!confirmed) return;

        setWebsites(validWebsites);
        setActiveCategory("All");
        setSearch("");

        alert("Websites imported successfully!");
      } catch {
        alert("Invalid backup file. Please select a valid Web Station backup.");
      } finally {
        event.target.value = "";
      }
    };

    reader.onerror = () => {
      alert("Unable to read the backup file.");
      event.target.value = "";
    };

    reader.readAsText(file);
  };

  const handleToggleFavorite = (id) => {
    setWebsites((prev) =>
      prev.map((website) =>
        website.id === id
          ? { ...website, favorite: !website.favorite }
          : website,
      ),
    );
  };
  const handleEdit = (website) => {
    setEditingWebsite(website);
    setShowModal(true);
  };

  const handleDelete = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this website?",
    );

    if (confirmed) {
      setWebsites((prev) => prev.filter((website) => website.id !== id));
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingWebsite(null);
  };

  const openAddModal = () => {
    setEditingWebsite(null);
    setShowModal(true);
  };

  return (
    <div className={`app ${darkMode ? "dark" : "light"}`}>
      <div className="dashboard">
        {/* Navbar */}
        <header className="navbar">
          <a href="/" className="brand">
            <div className="brand-icon">
              <Bookmark size={23} />
            </div>
            <div>
              <h1>Web Station</h1>
              <p>Your personal web space</p>
            </div>
          </a>

          <div className="nav-actions">
            <button
              className="theme-btn"
              onClick={() => setDarkMode(!darkMode)}
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun size={19} /> : <Moon size={19} />}
            </button>

            <button
              className="utility-btn"
              onClick={handleExport}
              title="Export Backup"
            >
              <Download size={17} />
              <span>Export</span>
            </button>

            <button
              className="utility-btn"
              onClick={() => importInputRef.current?.click()}
              title="Import Backup"
            >
              <Upload size={17} />
              <span>Import</span>
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              hidden
              onChange={handleImport}
            />
            <button className="add-btn" onClick={openAddModal}>
              <Plus size={19} />
              <span>Add Website</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main>
          <section className="welcome-section">
            <div>
              <span className="eyebrow">PERSONAL DASHBOARD</span>
              <h2>All your websites, one place.</h2>
              <p>Keep your important websites organized and accessible.</p>
            </div>

            <div className="website-count">
              <Globe size={20} />
              <div>
                <strong>{websites.length}</strong>
                <span>Total Websites</span>
              </div>
            </div>
          </section>

          {/* Search */}
          <section className="toolbar">
            <div className="search-box">
              <Search size={19} />
              <input
                type="text"
                placeholder="Search websites..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  className="clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </section>

          <div className="sort-toolbar">
            <div className="sort-label">
              <ArrowDownAZ size={17} />
              <span>Sort by:</span>
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="sort-select"
            >
              <option value="newest">Recently Added</option>
              <option value="az">Name (A-Z)</option>
              <option value="za">Name (Z-A)</option>
            </select>
          </div>
          {/* Categories */}
          <section className="category-section">
            <div className="section-heading">
              <h3>Categories</h3>
            </div>

            <div className="category-list">
              {categories.map((category) => {
                const Icon = category.icon;

                return (
                  <button
                    key={category.name}
                    className={`category-btn ${
                      activeCategory === category.name ? "active" : ""
                    }`}
                    onClick={() => setActiveCategory(category.name)}
                  >
                    <Icon size={17} />
                    <span>{category.name}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Website Cards */}
          <section className="websites-section">
            <div className="section-heading">
              <div>
                <h3>
                  {activeCategory === "All" ? "Your Websites" : activeCategory}
                </h3>
                <p>{filteredWebsites.length} websites found</p>
              </div>
            </div>

            {filteredWebsites.length > 0 ? (
              <div className="website-grid">
                {filteredWebsites.map((website) => (
                  <article className="website-card" key={website.id}>
                    <div className="card-top">
                      <div className="website-logo">
                        <img
                          src={website.logo || getWebsiteIcon(website.url)}
                          alt={`${website.name} logo`}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getWebsiteIcon(website.url);
                          }}
                        />
                      </div>

                      <div className="card-actions">
                        <button
                          className={`favorite-action ${
                            website.favorite ? "is-favorite" : ""
                          }`}
                          onClick={() => handleToggleFavorite(website.id)}
                          aria-label="Toggle favorite"
                          title={
                            website.favorite
                              ? "Remove from favorites"
                              : "Add to favorites"
                          }
                        >
                          <Heart
                            size={17}
                            fill={website.favorite ? "currentColor" : "none"}
                          />
                        </button>

                        <button
                          onClick={() => handleEdit(website)}
                          aria-label="Edit website"
                          title="Edit"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className="delete-action"
                          onClick={() => handleDelete(website.id)}
                          aria-label="Delete website"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="card-info">
                      <h4>{website.name}</h4>
                      <p>{website.description}</p>
                    </div>

                    <div className="card-bottom">
                      <span className="category-badge">{website.category}</span>

                      <a
                        href={website.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="go-btn"
                      >
                        Go <ExternalLink size={15} />
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">
                  <Globe size={32} />
                </div>
                <h3>No websites found</h3>
                <p>
                  {search
                    ? "Try another search keyword."
                    : "Add your first website to get started."}
                </p>

                {!search && (
                  <button className="add-btn" onClick={openAddModal}>
                    <Plus size={18} />
                    Add Website
                  </button>
                )}
              </div>
            )}
          </section>
        </main>

        <footer className="footer">
          <p>
            Made for your productivity <span>♥</span>
          </p>
          <p>Web Station © {new Date().getFullYear()}</p>
        </footer>
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <WebsiteModal
          website={editingWebsite}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function WebsiteModal({ website, onClose, onSave }) {
  const [formData, setFormData] = useState({
    name: website?.name || "",
    url: website?.url || "",
    description: website?.description || "",
    category: website?.category || "Work",
    logo: website?.logo || "",
  });

  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();

    const url = normalizeUrl(formData.url);

    try {
      new URL(url);
    } catch {
      setError("Please enter a valid website URL.");
      return;
    }

    if (!["http:", "https:"].includes(new URL(url).protocol)) {
      setError("Only HTTP and HTTPS website URLs are supported.");
      return;
    }

    onSave({ ...formData, url });
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      alert("Logo size must be less than 1 MB.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      setFormData((prev) => ({
        ...prev,
        logo: reader.result,
      }));
    };

    reader.readAsDataURL(file);
  };
  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3>{website ? "Edit Website" : "Add New Website"}</h3>
            <p>
              {website
                ? "Update your website information."
                : "Add a website to your personal collection."}
            </p>
          </div>

          <button className="close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Website Name</label>
            <input
              type="text"
              placeholder="e.g. GitHub"
              value={formData.name}
              onChange={(e) => updateField("name", e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Website Logo (Optional)</label>

            <div className="logo-upload-box">
              <div className="logo-preview">
                {formData.logo ? (
                  <img src={formData.logo} alt="Logo preview" />
                ) : (
                  <ImagePlus size={25} />
                )}
              </div>

              <div className="logo-upload-content">
                <label htmlFor="website-logo" className="upload-label">
                  <Upload size={15} />
                  Upload Logo
                </label>

                <input
                  id="website-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  hidden
                />

                <span>PNG, JPG, WEBP or SVG · Max 1 MB</span>

                {formData.logo && (
                  <button
                    type="button"
                    className="remove-logo"
                    onClick={() => updateField("logo", "")}
                  >
                    Remove Logo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="form-group">
            <label>Website URL</label>
            <input
              type="text"
              placeholder="e.g. https://github.com"
              value={formData.url}
              onChange={(e) => updateField("url", e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              placeholder="Write a short description..."
              value={formData.description}
              onChange={(e) => updateField("description", e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select
              value={formData.category}
              onChange={(e) => updateField("category", e.target.value)}
            >
              {categories
                .filter(
                  (category) => !["All", "Favorites"].includes(category.name),
                )
                .map((category) => (
                  <option key={category.name} value={category.name}>
                    {category.name}
                  </option>
                ))}
            </select>
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="modal-actions">
            <button type="button" className="cancel-btn" onClick={onClose}>
              Cancel
            </button>

            <button type="submit" className="add-btn save-btn">
              <Plus size={17} />
              {website ? "Save Changes" : "Add Website"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default App;
