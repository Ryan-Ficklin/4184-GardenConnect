import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  CalendarDays,
  Check,
  Flower2,
  Heart,
  HelpCircle,
  Home,
  ImagePlus,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Send,
  Shovel,
  Sprout,
  Users,
  Leaf,
  X,
} from "lucide-react";
import {
  initialPosts,
  people,
  relativeTime,
  eventDate,
  eventTime,
  selectPosts,
} from "./data";

const typeIcons = { Question: HelpCircle, Event: CalendarDays, Job: Shovel };
const emptyDraft = {
  title: "",
  body: "",
  type: "",
  date: "",
  time: "",
  photos: [],
};
function localDateValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function openPicker(event) {
  try {
    event.currentTarget.showPicker?.();
  } catch {
    // Some browsers open the native picker automatically on click.
  }
}
function Avatar({ name, small = false }) {
  const person = people[name];
  return (
    <span
      aria-hidden="true"
      className={`avatar ${person?.color || "green"} ${small ? "small" : ""}`}
    >
      {person?.initials || name.slice(0, 2).toUpperCase()}
    </span>
  );
}
function Tag({ type }) {
  const Icon = typeIcons[type];
  return (
    <span className={`tag ${type.toLowerCase()}`}>
      <Icon size={13} />
      {type}
    </span>
  );
}
function sortComments(comments, sort) {
  return [...comments].sort((a, b) => {
    switch (sort) {
      case "Newest":
        return b.created - a.created;

      case "Oldest":
        return a.created - b.created;

      case "Highest upvotes":
      default:
        return b.likes - a.likes || b.created - a.created;
    }
  });
}
function App() {
  const [posts, setPosts] = useState(initialPosts);
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountMenu = useRef(null);
  const accountTrigger = useRef(null);
  const [route, setRoute] = useState(() => location.hash.slice(1) || "/");
  const [user, setUser] = useState(null);
  const [accounts, setAccounts] = useState(() =>
    Object.entries(people).map(([name, person]) => ({
      name,
      password: person.password,
    })),
  );
  const [auth, setAuth] = useState(null);
  const [authError, setAuthError] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All posts");
  const [sort, setSort] = useState("Newest");
  const [commentSort, setCommentSort] = useState("Highest upvotes");
  const [savedByUser, setSavedByUser] = useState(() => new Map());
  const [likedByUser, setLikedByUser] = useState(() => new Map());
  const saved = user ? savedByUser.get(user) || [] : [];
  const liked = user ? likedByUser.get(user) || [] : [];
  const [voted, setVoted] = useState([]);
  const [draft, setDraft] = useState(emptyDraft);
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState("");
  const [lightbox, setLightbox] = useState(null);
  const fileInput = useRef(null);
  const authDialog = useRef(null);
  const returnFocus = useRef(null);
  const photoUrls = useRef([]);
  useEffect(() => {
    const listener = () => {
      setRoute(location.hash.slice(1) || "/");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  useEffect(() => {
    if (auth) {
      returnFocus.current = document.activeElement;
      authDialog.current?.showModal();
    } else {
      authDialog.current?.close();
      returnFocus.current?.focus();
    }
  }, [auth]);
  useEffect(
    () => () => photoUrls.current.forEach((url) => URL.revokeObjectURL(url)),
    [],
  );
  useEffect(() => {
    if (!accountOpen) return;
    const dismiss = (event) => {
      if (!accountMenu.current?.contains(event.target)) setAccountOpen(false);
    };
    const escape = (event) => {
      if (event.key === "Escape") {
        setAccountOpen(false);
        accountTrigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [accountOpen]);
  const profile = route.startsWith("/user/")
    ? decodeURIComponent(route.slice(6))
    : null;
  const selected = route.startsWith("/post/")
    ? posts.find((p) => p.id === route.slice(6))
    : null;
  const isNew = route === "/new";
  const isMessages = route === "/messages";
  const savedOnly = route === "/saved";
  const isFeed = route === "/" || !!profile || savedOnly;
  const isHome = route === "/";
  function navigate(path) {
    setAccountOpen(false);
    setMenuOpen(false);
    if (path === "/") {
      setQuery("");
      setType("All posts");
    }
    location.hash = path;
  }
  function openProfile(name) {
    setQuery("");
    setType("All posts");
    navigate(`/user/${encodeURIComponent(name)}`);
  }
  function requireUser(action) {
    if (!user) {
      setAuthError("");
      setAuth("login");
      return;
    }
    action();
  }
  function newPost() {
    requireUser(() => navigate("/new"));
  }
  function toggleSave(id) {
    requireUser(() => {
      setSavedByUser((prev) => {
        const next = new Map(prev);
        const current = prev.get(user) || [];
        next.set(
          user,
          current.includes(id)
            ? current.filter((v) => v !== id)
            : [...current, id],
        );
        return next;
      });
    });
  }

  function toggleLike(id) {
    requireUser(() => {
      const exists = liked.includes(id);

      setLikedByUser((prev) => {
        const next = new Map(prev);
        const current = prev.get(user) || [];
        next.set(
          user,
          exists ? current.filter((v) => v !== id) : [...current, id],
        );
        return next;
      });

      setPosts((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, likes: p.likes + (exists ? -1 : 1) } : p,
        ),
      );
    });
  }
  function voteComment(postId, commentId) {
    requireUser(() => {
      const exists = voted.includes(commentId);
      setVoted((prev) =>
        exists ? prev.filter((v) => v !== commentId) : [...prev, commentId],
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: p.comments.map((c) =>
                  c.id === commentId
                    ? { ...c, likes: c.likes + (exists ? -1 : 1) }
                    : c,
                ),
              }
            : p,
        ),
      );
    });
  }
  function addComment(postId, body, parent = null) {
    if (!user || !body.trim()) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: crypto.randomUUID(),
                  author: user,
                  body: body.trim(),
                  parent,
                  likes: 0,
                  created: Date.now(),
                },
              ],
            }
          : p,
      ),
    );
    setToast(
      parent ? "Your reply has been added." : "Your comment has been added.",
    );
  }
  function deleteComment(postId, commentId) {
    if (!user) return;

    const post = posts.find((p) => p.id === postId);
    const comment = post?.comments.find((c) => c.id === commentId);

    // Only the original author can delete their comment.
    if (!comment || comment.author !== user || comment.deleted) {
      return;
    }

    // Prevent accidental deletion.
    if (!window.confirm("Are you sure you want to delete this comment?")) {
      return;
    }

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: p.comments.map((c) =>
                c.id === commentId && c.author === user && !c.deleted
                  ? {
                      ...c,
                      body: "<deleted by user>",
                      deleted: true,
                    }
                  : c,
              ),
            }
          : p,
      ),
    );

    setToast("Your comment has been deleted.");
  }
  function submitAuth(e) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const name = fields.get("username").trim();
    const password = fields.get("password");

    if (!name || !password)
      return setAuthError("Please enter a username and password.");

    const existing = accounts.find(
      (a) => a.name.toLowerCase() === name.toLowerCase(),
    );

    if (auth === "signup") {
      if (password !== fields.get("confirm"))
        return setAuthError("Your passwords don’t match. Please try again.");
      if (existing)
        return setAuthError("That username is taken. Please choose another.");

      setAccounts((prev) => [...prev, { name, password }]);
    } else if (!existing || existing.password !== password) {
      return setAuthError("That username or password is incorrect.");
    }

    const accountName = existing?.name || name;
    setUser(accountName);
    setAuth(null);
    setAuthError("");
    setToast(
      `Welcome${auth === "signup" ? " to the garden" : " back"}, ${accountName}!`,
    );
  }
  async function addPhotos(e) {
    const files = [...e.target.files];
    e.target.value = "";
    if (draft.photos.length + files.length > 4)
      return setFormError("You can add up to 4 photos.");
    if (
      files.some(
        (f) =>
          !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
            f.type,
          ) || f.size > 5 * 1024 * 1024,
      )
    )
      return setFormError(
        "Choose JPG, PNG, WebP, or GIF photos under 5 MB each.",
      );
    const images = files.map((file) => {
      const url = URL.createObjectURL(file);
      photoUrls.current.push(url);
      return { url, name: file.name };
    });
    setDraft((prev) => ({ ...prev, photos: [...prev.photos, ...images] }));
    setFormError("");
  }
  function publish(e) {
    e.preventDefault();
    if (!user) return setAuth("login");
    if (!draft.title.trim() || !draft.body.trim() || !draft.type)
      return setFormError(
        "Add a title, description, and post type before publishing.",
      );
    if (draft.type === "Event" && (!draft.date || !draft.time))
      return setFormError("Events need a date and time.");
    if (draft.type === "Event" && draft.date < localDateValue(new Date()))
      return setFormError("Choose an event date that is today or later.");
    const id = crypto.randomUUID();
    setPosts((prev) => [
      {
        ...draft,
        title: draft.title.trim(),
        body: draft.body.trim(),
        date: draft.type === "Event" ? draft.date : undefined,
        time: draft.type === "Event" ? draft.time : undefined,
        photos: draft.photos.map((p) => p.url),
        id,
        author: user,
        created: Date.now(),
        likes: 0,
        comments: [],
      },
      ...prev,
    ]);
    setDraft(emptyDraft);
    setFormError("");
    navigate(`/post/${id}`);
    setToast("Your post is live. Let’s grow the conversation!");
  }
  const filtered = selectPosts(posts, {
    profile,
    savedOnly,
    saved,
    type,
    query,
    sort,
  });
  const authorLink = (name) => (
    <button className="author-link" onClick={() => openProfile(name)}>
      {name}
    </button>
  );
  function PostCard({ post }) {
    return (
      <article
        className="post-card"
        role="link"
        tabIndex={0}
        aria-label={`Open post: ${post.title}`}
        onClick={(event) => {
          if (!event.target.closest("button")) navigate(`/post/${post.id}`);
        }}
        onKeyDown={(event) => {
          if (
            !event.target.closest("button") &&
            (event.key === "Enter" || event.key === " ")
          ) {
            event.preventDefault();
            navigate(`/post/${post.id}`);
          }
        }}
      >
        <div className="post-meta">
          <Avatar name={post.author} small />
          <div>
            {authorLink(post.author)}
            <span className="post-age">{relativeTime(post.created)}</span>
          </div>
          <Tag type={post.type} />
        </div>
        <div className="post-content">
          <div className="post-copy">
            <button
              className="post-title"
              onClick={() => navigate(`/post/${post.id}`)}
            >
              <h3>{post.title}</h3>
            </button>
            <p>{post.body}</p>
            {post.type === "Event" && (
              <div className="event-inline">
                <CalendarDays size={14} />
                {eventDate(post.date, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
                <span>·</span>
                {eventTime(post.time)}
              </div>
            )}
          </div>
          {post.photos.length > 0 && (
            <button
              className="post-photo"
              onClick={() => navigate(`/post/${post.id}`)}
              aria-label={`Open ${post.title}`}
            >
              <img
                src={post.photos[0]}
                alt={
                  post.type === "Question"
                    ? "Tomatoes growing on a vine"
                    : post.type === "Event"
                      ? "Young seedlings growing in biodegradable pots"
                      : "A garden trowel and pots on a worktable"
                }
                loading="lazy"
              />
            </button>
          )}
        </div>
        <div className="post-actions">
          <button
            aria-label={`Like ${post.title}`}
            aria-pressed={liked.includes(post.id)}
            className={liked.includes(post.id) ? "is-liked" : ""}
            onClick={() => toggleLike(post.id)}
          >
            <Heart
              size={17}
              fill={liked.includes(post.id) ? "currentColor" : "none"}
            />
            {post.likes}
            <span className="action-label">likes</span>
          </button>
          <button onClick={() => navigate(`/post/${post.id}`)}>
            <MessageCircle size={17} />
            {post.comments.length}
            <span className="action-label">comments</span>
          </button>
          <button
            className={`save-action ${saved.includes(post.id) ? "is-saved" : ""}`}
            aria-label={`${saved.includes(post.id) ? "Unsave" : "Save"} ${post.title}`}
            aria-pressed={saved.includes(post.id)}
            onClick={() => toggleSave(post.id)}
          >
            <Bookmark
              size={17}
              fill={saved.includes(post.id) ? "currentColor" : "none"}
            />
            <span>{saved.includes(post.id) ? "Saved" : "Save"}</span>
          </button>
        </div>
      </article>
    );
  }
  return (
    <>
      <header className="topbar">
        <button
          className="brand"
          onClick={() => navigate("/")}
          aria-label="GardenConnect home"
        >
          <span className="brand-mark">
            <Sprout size={29} strokeWidth={1.6} />
          </span>
          <span>
            Garden<span className="brand-green">Connect</span>
          </span>
        </button>
        <div
          id="header-navigation"
          className={`top-navigation ${menuOpen ? "is-open" : ""}`}
        >
          <nav aria-label="Main navigation">
            <button
              aria-label="Community feed"
              title="Community feed"
              className={route === "/" ? "nav-link active" : "nav-link"}
              onClick={() => navigate("/")}
            >
              <Home size={19} />
            </button>
            {user && (
              <>
                <button
                  aria-label="Saved posts"
                  title="Saved posts"
                  className={savedOnly ? "nav-link active" : "nav-link"}
                  onClick={() => {
                    setQuery("");
                    setType("All posts");
                    navigate("/saved");
                  }}
                >
                  <Bookmark size={19} />
                </button>
                {/* <button
                  aria-label="Messages"
                  title="Messages"
                  className={isMessages ? "nav-link active" : "nav-link"}
                  onClick={() => navigate("/messages")}
                >
                  <MessageCircle size={19} />
                </button> */}
              </>
            )}
          </nav>
        </div>
        <div className="header-actions">
          {user ? (
            <div
              className="account-menu"
              ref={accountMenu}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setAccountOpen(false);
              }}
            >
              <button
                ref={accountTrigger}
                className="account-button"
                aria-label="Account options"
                aria-expanded={accountOpen}
                aria-controls="account-options"
                onClick={() => {
                  setAccountOpen((open) => !open);
                  setMenuOpen(false);
                }}
              >
                <Avatar name={user} small />
                <span>{user}</span>
              </button>
              {accountOpen && (
                <div id="account-options" className="account-dropdown">
                  <button
                    onClick={() => {
                      openProfile(user);
                      accountTrigger.current?.focus();
                    }}
                  >
                    <Users size={16} />
                    Profile
                  </button>
                  <button
                    onClick={() => {
                      setUser(null);
                      navigate("/");
                      setToast("You've been logged out.");
                    }}
                  >
                    <LogOut size={16} />
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                className="login-link"
                onClick={() => {
                  setAuthError("");
                  setAuth("login");
                }}
              >
                Log in
              </button>
              <button
                className="button primary compact"
                onClick={() => {
                  setAuthError("");
                  setAuth("signup");
                }}
              >
                Sign up
              </button>
            </>
          )}
        </div>
        <button
          className="icon-button menu-toggle"
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          aria-controls="header-navigation"
          onClick={() => {
            setMenuOpen((open) => !open);
            setAccountOpen(false);
          }}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </header>
      {route === "/" && (
        <button className="button primary floating-new-post" onClick={newPost}>
          <Plus size={20} />
          New post
        </button>
      )}
      <div className="app-layout">
        <main id="main-content" className="main-area">
          {(savedOnly || profile) && (
            <button className="back-link" onClick={() => navigate("/")}>
              <ArrowLeft size={16} />
              Back to the community
            </button>
          )}
          {isFeed && (
            <>
              {profile && (
                <section className="profile-header">
                  <div className="profile-info">
                    <Avatar name={profile} />
                    <div>
                      <span className="eyebrow">COMMUNITY GARDENER</span>
                      <h1>{profile}</h1>
                      <p>
                        {people[profile]?.bio ||
                          "Putting down roots in the GardenConnect community."}
                      </p>
                    </div>
                  </div>
                </section>
              )}
              {savedOnly}
              <div className="feed-layout">
                <section className="feed-column">
                  <div className="section-heading">
                    <div>
                      <h2>
                        {profile
                          ? "Posts & conversations"
                          : savedOnly
                            ? "Your collection"
                            : "The Community Patch"}
                      </h2>
                      <p>
                        {profile
                          ? `Explore ${profile}'s activity.`
                          : savedOnly
                            ? "Pick up where you left off."
                            : "Find something new!"}
                      </p>
                    </div>
                    <span className="post-count">{filtered.length} posts</span>
                  </div>
                  <div className="feed-controls">
                    <label className="search-box">
                      <Search size={19} />
                      <input
                        aria-label="Search posts and comments"
                        placeholder={
                          profile
                            ? "Search this gardener’s posts and comments…"
                            : "Search posts, questions, and comments…"
                        }
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                      {query && (
                        <button
                          aria-label="Clear search"
                          onClick={() => setQuery("")}
                        >
                          <X size={16} />
                        </button>
                      )}
                    </label>
                    <div className="filter-row">
                      <div className="filter-tabs" aria-label="Filter posts">
                        {["All posts", "Question", "Event", "Job"].map((t) => {
                          const Icon = typeIcons[t] || Sprout;
                          return (
                            <button
                              key={t}
                              aria-pressed={type === t}
                              className={
                                type === t ? "filter active" : "filter"
                              }
                              onClick={() => setType(t)}
                            >
                              <Icon size={15} />
                              {t === "All posts" ? t : `${t}s`}
                            </button>
                          );
                        })}
                      </div>
                      <label className="sort-select">
                        <ArrowDownUp size={14} />
                        <select
                          aria-label="Sort posts"
                          value={sort}
                          onChange={(e) => setSort(e.target.value)}
                        >
                          <option>Newest</option>
                          <option>Most liked</option>
                        </select>
                      </label>
                    </div>
                  </div>
                  <div className="post-list">
                    {filtered.length ? (
                      filtered.map((post) => (
                        <PostCard key={post.id} post={post} />
                      ))
                    ) : (
                      <div className="empty-state">
                        <Sprout size={38} />
                        <h3>
                          {savedOnly && !saved.length
                            ? "Save a little inspiration"
                            : "No posts in this patch yet"}
                        </h3>
                        <p>
                          {savedOnly && !saved.length
                            ? "Tap the bookmark on any post to keep it here."
                            : "Try another search or filter"}
                        </p>
                        <button
                          className="button secondary"
                          onClick={() => {
                            setQuery("");
                            setType("All posts");
                            if (savedOnly && !saved.length) navigate("/");
                          }}
                        >
                          {" "}
                          {savedOnly && !saved.length
                            ? "Explore the community"
                            : "Clear filters"}
                        </button>
                      </div>
                    )}
                  </div>
                  {filtered.length > 0 && (
                    <div className="feed-end">
                      <Sprout size={19} />
                      <span>You’re all caught up.</span>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
          {isNew && (
            <div className="editor-layout">
              <section className="editor-main">
                <button className="back-link" onClick={() => navigate("/")}>
                  <ArrowLeft size={16} />
                  Back to the community
                </button>
                <h1>Plant a conversation!</h1>
                <form className="editor-card" onSubmit={publish}>
                  <label className="field-label" htmlFor="post-title">
                    Title <span>Required</span>
                  </label>
                  <input
                    id="post-title"
                    required
                    maxLength={150}
                    value={draft.title}
                    placeholder="Give your post a little introduction"
                    onChange={(e) =>
                      setDraft({ ...draft, title: e.target.value })
                    }
                  />
                  <div className="field-label">
                    Post type <span>Required · Choose one</span>
                  </div>
                  <div className="type-choices">
                    {["Question", "Event", "Job"].map((t) => {
                      const Icon = typeIcons[t];
                      return (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={draft.type === t}
                          className={`type-choice ${draft.type === t ? "selected" : ""}`}
                          onClick={() => {
                            setDraft({ ...draft, type: t });
                            setFormError("");
                          }}
                        >
                          <Icon size={22} />
                          <strong>{t}</strong>
                          <small>
                            {t === "Question"
                              ? "Ask the community"
                              : t === "Event"
                                ? "Bring people together"
                                : "Find a helping hand"}
                          </small>
                          {draft.type === t && (
                            <Check size={16} className="type-check" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {draft.type === "Event" && (
                    <div className="event-fields">
                      <div>
                        <label className="field-label" htmlFor="event-date">
                          Event date <span>Required</span>
                        </label>
                        <input
                          id="event-date"
                          type="date"
                          required
                          min={localDateValue(new Date())}
                          value={draft.date}
                          onClick={openPicker}
                          onChange={(e) =>
                            setDraft({ ...draft, date: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="event-time">
                          Start time <span>Required · Local time</span>
                        </label>
                        <input
                          id="event-time"
                          type="time"
                          required
                          value={draft.time}
                          onClick={openPicker}
                          onChange={(e) =>
                            setDraft({ ...draft, time: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  )}
                  <label className="field-label" htmlFor="post-description">
                    Description <span>Required</span>
                  </label>
                  <textarea
                    id="post-description"
                    required
                    rows={7}
                    maxLength={10000}
                    value={draft.body}
                    placeholder="Tell us a little more. Include everything your neighbors should know…"
                    onChange={(e) =>
                      setDraft({ ...draft, body: e.target.value })
                    }
                  />
                  <div className="field-label">
                    Photos <span>Optional · Up to 4 photos</span>
                  </div>
                  <input
                    ref={fileInput}
                    className="visually-hidden"
                    tabIndex={-1}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    onChange={addPhotos}
                    aria-label="Upload photos"
                  />
                  <div className="photo-upload-row">
                    {draft.photos.map((photo, i) => (
                      <div className="upload-preview" key={photo.url}>
                        <img src={photo.url} alt={photo.name} />
                        <button
                          type="button"
                          aria-label={`Remove photo ${i + 1}`}
                          onClick={() =>
                            setDraft({
                              ...draft,
                              photos: draft.photos.filter(
                                (_, index) => index !== i,
                              ),
                            })
                          }
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                    {draft.photos.length < 4 && (
                      <button
                        type="button"
                        className="upload-button"
                        onClick={() => fileInput.current.click()}
                      >
                        <ImagePlus size={25} />
                        <strong>Add photos</strong>
                        <span>JPG, PNG, WebP or GIF · 5 MB each</span>
                      </button>
                    )}
                  </div>
                  {formError && (
                    <p className="form-error" role="alert">
                      {formError}
                    </p>
                  )}
                  <div className="editor-footer">
                    <span>
                      <Avatar name={user || "Guest"} small />
                      Posting as <strong>{user || "Guest"}</strong>
                    </span>
                    <div>
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => navigate("/")}
                      >
                        Cancel
                      </button>
                      <button className="button primary" type="submit">
                        <Sprout size={17} />
                        Publish post
                      </button>
                    </div>
                  </div>
                </form>
              </section>
            </div>
          )}
          {selected && (
            <div className="detail-layout">
              <section className="detail-main">
                <button className="back-link" onClick={() => navigate("/")}>
                  <ArrowLeft size={16} />
                  Back to the community
                </button>
                <article className="detail-card">
                  <Tag type={selected.type} />
                  <h1>{selected.title}</h1>
                  <div className="detail-author">
                    <Avatar name={selected.author} />
                    <div>
                      {authorLink(selected.author)}
                      <span>{relativeTime(selected.created)}</span>
                    </div>
                    <button
                      className="icon-button detail-bookmark"
                      aria-label={`${saved.includes(selected.id) ? "Unsave" : "Save"} post`}
                      aria-pressed={saved.includes(selected.id)}
                      onClick={() => toggleSave(selected.id)}
                    >
                      <Bookmark
                        size={21}
                        fill={
                          saved.includes(selected.id) ? "currentColor" : "none"
                        }
                      />
                    </button>
                  </div>
                  {selected.type === "Event" && (
                    <div className="event-banner">
                      <CalendarDays size={22} />
                      <div>
                        <strong>
                          {eventDate(selected.date, {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </strong>
                        <span>{eventTime(selected.time)} · Local time</span>
                      </div>
                    </div>
                  )}
                  <p className="detail-body">{selected.body}</p>
                  {selected.photos.length > 0 && (
                    <div
                      className={`detail-photos ${selected.photos.length > 1 ? "multiple" : ""}`}
                    >
                      {selected.photos.map((photo, i) => (
                        <button
                          key={photo}
                          onClick={() => setLightbox(photo)}
                          aria-label={`View photo ${i + 1}`}
                        >
                          <img
                            src={photo}
                            alt={`Photo ${i + 1} for ${selected.title}`}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="post-actions">
                    <button
                      className={liked.includes(selected.id) ? "is-liked" : ""}
                      aria-label="Like post"
                      aria-pressed={liked.includes(selected.id)}
                      onClick={() => toggleLike(selected.id)}
                    >
                      <Heart
                        size={18}
                        fill={
                          liked.includes(selected.id) ? "currentColor" : "none"
                        }
                      />
                      {selected.likes} likes
                    </button>
                    <span>
                      <MessageCircle size={18} />
                      {selected.comments.length} comments
                    </span>{" "}
                  </div>
                </article>
                <section className="comments-section">
                  <div className="comments-heading">
                    <h2>The conversation</h2>

                    <label className="sort-select comment-sort">
                      <ArrowDownUp size={14} />
                      <select
                        aria-label="Sort comments"
                        value={commentSort}
                        onChange={(e) => setCommentSort(e.target.value)}
                      >
                        <option value="Highest upvotes">Highest upvotes</option>
                        <option value="Newest">Newest first</option>
                        <option value="Oldest">Oldest first</option>
                      </select>
                    </label>
                  </div>
                  {user ? (
                    <CommentComposer
                      key={selected.id}
                      onSubmit={(body) => addComment(selected.id, body)}
                      user={user}
                    />
                  ) : (
                    <div className="comment-signin">
                      <Sprout size={24} />
                      <p> Log in to add to the conversation. </p>
                      <button
                        className="button primary compact"
                        onClick={() => {
                          setAuthError("");
                          setAuth("login");
                        }}
                      >
                        Log in to comment
                      </button>
                    </div>
                  )}
                  <div className="comment-list">
                    {sortComments(
                      selected.comments.filter((c) => !c.parent),
                      commentSort,
                    ).map((comment) => (
                      <Comment
                        key={comment.id}
                        comment={comment}
                        comments={selected.comments}
                        user={user}
                        authorLink={authorLink}
                        voted={voted}
                        sort={commentSort}
                        onVote={(id) => voteComment(selected.id, id)}
                        onReply={(body, parent) =>
                          addComment(selected.id, body, parent)
                        }
                        onDelete={(id) => deleteComment(selected.id, id)}
                        onLogin={() => setAuth("login")}
                      />
                    ))}

                    {selected.comments.length === 0 && (
                      <p className="no-comments">Be the first to say hello.</p>
                    )}
                  </div>
                </section>
              </section>
            </div>
          )}
          {isMessages && (
            <section className="coming-soon">
              <span className="large-icon">
                <MessageCircle size={38} />
              </span>
              <h1>Under construction.</h1>
              <p>
                Private messages are coming soon. For now, meet your neighbors
                in the comments and keep the conversation growing.
              </p>
              <button className="button primary" onClick={() => navigate("/")}>
                Back to the community
                <ArrowRight size={17} />
              </button>
            </section>
          )}
          {!isFeed && !isNew && !selected && !isMessages && (
            <section className="empty-state">
              <Sprout size={40} />
              <h1>This patch hasn’t been planted.</h1>
              <p>We couldn’t find that page.</p>
              <button className="button primary" onClick={() => navigate("/")}>
                Back to the community
              </button>
            </section>
          )}
        </main>
      </div>
      <dialog
        ref={authDialog}
        className="auth-dialog"
        onCancel={() => setAuth(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setAuth(null);
        }}
      >
        {auth && (
          <div className="auth-content">
            <button
              className="icon-button modal-close"
              aria-label="Close login"
              onClick={() => setAuth(null)}
            >
              <X size={21} />
            </button>
            <span className="auth-sprout">
              <Sprout size={34} />
            </span>
            <h2>
              {auth === "signup"
                ? "Join GardenConnect today!"
                : "Welcome back to GardenConnect!"}
            </h2>
            <form key={auth} onSubmit={submitAuth}>
              <label htmlFor="username">Username</label>
              <input
                autoFocus
                id="username"
                name="username"
                required
                maxLength={40}
                autoComplete="username"
                placeholder="Your name in the community"
              />
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                maxLength={100}
                autoComplete={
                  auth === "signup" ? "new-password" : "current-password"
                }
                placeholder="Enter your password"
              />
              {auth === "signup" && (
                <>
                  <label htmlFor="confirm">Confirm password</label>
                  <input
                    id="confirm"
                    name="confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                  />
                </>
              )}
              {authError && (
                <p role="alert" className="form-error">
                  {authError}
                </p>
              )}
              <button type="submit" className="button primary">
                {auth === "signup" ? "Create account" : "Log in"}
                <ArrowRight size={17} />
              </button>
            </form>
            <p className="auth-switch">
              {auth === "signup"
                ? "Already have an account?"
                : "New to the garden?"}{" "}
              <button
                onClick={() => {
                  setAuthError("");
                  setAuth(auth === "signup" ? "login" : "signup");
                }}
              >
                {auth === "signup" ? "Log in" : "Create an account"}
              </button>
            </p>
          </div>
        )}
      </dialog>
      {lightbox && (
        <PhotoDialog photo={lightbox} onClose={() => setLightbox(null)} />
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={18} />
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  );
}
function CommentComposer({ onSubmit, user, reply = false, onCancel }) {
  const [text, setText] = useState("");
  const inputId = useId();
  return (
    <form
      className={`comment-composer ${reply ? "reply-composer" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) {
          onSubmit(text);
          setText("");
          onCancel?.();
        }
      }}
    >
      <div>
        <Avatar name={user} small />
        <label className="visually-hidden" htmlFor={inputId}>
          {reply ? "Your reply" : "Your comment"}
        </label>
        <textarea
          id={inputId}
          autoFocus={reply}
          required
          maxLength={3000}
          rows={reply ? 2 : 3}
          placeholder={reply ? "Type your reply..." : "Type your comment..."}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      <footer>
        {onCancel && (
          <button
            type="button"
            className="button secondary compact"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
        <button
          className="button primary compact"
          disabled={!text.trim()}
          type="submit"
        >
          <Send size={14} />
          {reply ? "Post reply" : "Post comment"}
        </button>
      </footer>
    </form>
  );
}

function Comment({
  comment,
  comments,
  user,
  authorLink,
  voted,
  sort,
  onVote,
  onReply,
  onDelete,
  onLogin,
}) {
  const [replying, setReplying] = useState(false);

  const isDeleted = Boolean(comment.deleted);

  const canDelete = user && user === comment.author && !isDeleted;

  const replies = sortComments(
    comments.filter((c) => c.parent === comment.id),
    sort,
  );

  return (
    <article className="comment">
      <div className="comment-top">
        <Avatar name={comment.author} small />
        {authorLink(comment.author)}
        <span>{relativeTime(comment.created)}</span>
      </div>

      <div className="comment-content">
        <p className={isDeleted ? "deleted-comment" : ""}>
          {isDeleted ? "<deleted by user>" : comment.body}
        </p>

        <div className="comment-actions">
          <button
            aria-label={`Upvote comment by ${comment.author}`}
            aria-pressed={voted.includes(comment.id)}
            className={voted.includes(comment.id) ? "is-voted" : ""}
            onClick={() => onVote(comment.id)}
          >
            <ArrowUp size={16} />
            {comment.likes}
          </button>

          <button onClick={() => (user ? setReplying(!replying) : onLogin())}>
            <MessageCircle size={14} />
            Reply
          </button>

          {canDelete && (
            <button
              type="button"
              className="delete-comment"
              aria-label="Delete your comment"
              onClick={() => {
                onDelete(comment.id);
              }}
            >
              Delete
            </button>
          )}
        </div>

        {replying && user && (
          <CommentComposer
            user={user}
            reply
            onCancel={() => setReplying(false)}
            onSubmit={(body) => onReply(body, comment.id)}
          />
        )}

        <div className="replies">
          {replies.map((c) => (
            <Comment
              key={c.id}
              comment={c}
              comments={comments}
              user={user}
              authorLink={authorLink}
              voted={voted}
              sort={sort}
              onVote={onVote}
              onReply={onReply}
              onDelete={onDelete}
              onLogin={onLogin}
            />
          ))}
        </div>
      </div>
    </article>
  );
}

function PhotoDialog({ photo, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="photo-dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <button
        autoFocus
        className="icon-button"
        aria-label="Close photo"
        onClick={onClose}
      >
        <X />
      </button>
      <img src={photo} alt="Expanded post photo" />
    </dialog>
  );
}
export default App;
