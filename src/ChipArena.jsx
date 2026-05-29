import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "./supabaseClient.js";

/* ----------------------------------------------------------------
   CHIP ARENA — head-to-head snack voting with a live Elo ladder.
   Ratings live in Supabase; voting goes through an atomic RPC so
   simultaneous votes can't clobber each other.
   ----------------------------------------------------------------*/

const CHIPS = [
  { id: "lays-classic", name: "Classic", brand: "Lay's", color: "#E9B500" },
  { id: "doritos-nacho", name: "Nacho Cheese", brand: "Doritos", color: "#D71920" },
  { id: "doritos-coolranch", name: "Cool Ranch", brand: "Doritos", color: "#2E6DB4" },
  { id: "cheetos", name: "Crunchy", brand: "Cheetos", color: "#F58220" },
  { id: "flamin-hot", name: "Flamin' Hot", brand: "Cheetos", color: "#B11116" },
  { id: "pringles-original", name: "Original", brand: "Pringles", color: "#C8102E" },
  { id: "ruffles-original", name: "Original", brand: "Ruffles", color: "#D32F2F" },
  { id: "tostitos-scoops", name: "Scoops!", brand: "Tostitos", color: "#009639" },
  { id: "fritos", name: "Original", brand: "Fritos", color: "#C0392B" },
  { id: "sunchips", name: "Harvest Cheddar", brand: "Sun Chips", color: "#F5A623" },
  { id: "funyuns", name: "Onion Rings", brand: "Funyuns", color: "#1E5631" },
  { id: "takis-fuego", name: "Fuego", brand: "Takis", color: "#7A1F2B" },
  { id: "kettle-seasalt", name: "Sea Salt", brand: "Kettle Brand", color: "#1B998B" },
  { id: "capecod", name: "Original", brand: "Cape Cod", color: "#00558C" },
  { id: "missvickies", name: "Salt & Vinegar", brand: "Miss Vickie's", color: "#3F7A3F" },
  { id: "utz", name: "Original", brand: "Utz", color: "#E2231A" },
  { id: "pirates-booty", name: "Aged White Cheddar", brand: "Pirate's Booty", color: "#00A4B4" },
  { id: "stacys", name: "Simply Naked Pita", brand: "Stacy's", color: "#A07A45" },
  { id: "terra", name: "Original", brand: "Terra Chips", color: "#6B2D5C" },
  { id: "popchips", name: "Sea Salt", brand: "Popchips", color: "#E94B8A" },
  { id: "bugles", name: "Original", brand: "Bugles", color: "#F2C200" },
  { id: "zapps-voodoo", name: "Voodoo", brand: "Zapp's", color: "#5B2A86" },
  { id: "wise", name: "Original", brand: "Wise", color: "#D6001C" },
  { id: "lays-scno", name: "Sour Cream & Onion", brand: "Lay's", color: "#2E8B57" },
  { id: "doritos-sweetchili", name: "Spicy Sweet Chili", brand: "Doritos", color: "#C2185B" },
  { id: "tostitos-lime", name: "Hint of Lime", brand: "Tostitos", color: "#7CB342" },
  { id: "pringles-scno", name: "Sour Cream & Onion", brand: "Pringles", color: "#388E3C" },
  { id: "kettle-bbq", name: "Backyard BBQ", brand: "Kettle Brand", color: "#A0522D" },
  { id: "lays-bbq", name: "Barbecue", brand: "Lay's", color: "#C0392B" },
  { id: "lays-saltvinegar", name: "Salt & Vinegar", brand: "Lay's", color: "#2E86AB" },
  { id: "lays-cheddar", name: "Cheddar & Sour Cream", brand: "Lay's", color: "#E08E0B" },
  { id: "lays-limon", name: "Limón", brand: "Lay's", color: "#9ACD32" },
  { id: "lays-dillpickle", name: "Dill Pickle", brand: "Lay's", color: "#7FB069" },
  { id: "lays-kettle", name: "Kettle Cooked Original", brand: "Lay's", color: "#D4A017" },
  { id: "doritos-flaminhot", name: "Flamin' Hot", brand: "Doritos", color: "#B11116" },
  { id: "doritos-dinamita", name: "Dinamita Chile Limón", brand: "Doritos", color: "#A51C30" },
  { id: "doritos-spicynacho", name: "Spicy Nacho", brand: "Doritos", color: "#E04A1F" },
  { id: "cheetos-puffs", name: "Puffs", brand: "Cheetos", color: "#F58220" },
  { id: "cheetos-jalapeno", name: "Cheddar Jalapeño", brand: "Cheetos", color: "#E67E22" },
  { id: "cheetos-flaminhot-puffs", name: "Flamin' Hot Puffs", brand: "Cheetos", color: "#C1272D" },
  { id: "ruffles-cheddar", name: "Cheddar & Sour Cream", brand: "Ruffles", color: "#E08E0B" },
  { id: "ruffles-flaminhot", name: "Flamin' Hot", brand: "Ruffles", color: "#B11116" },
  { id: "pringles-bbq", name: "BBQ", brand: "Pringles", color: "#B7410E" },
  { id: "pringles-cheddar", name: "Cheddar Cheese", brand: "Pringles", color: "#E1A500" },
  { id: "pringles-saltvinegar", name: "Salt & Vinegar", brand: "Pringles", color: "#2E86AB" },
  { id: "pringles-pizza", name: "Pizza", brand: "Pringles", color: "#C0392B" },
  { id: "tostitos-cantina", name: "Cantina Thin & Crispy", brand: "Tostitos", color: "#3A7D44" },
  { id: "tostitos-original", name: "Original Restaurant Style", brand: "Tostitos", color: "#2C8C3C" },
  { id: "fritos-chilicheese", name: "Chili Cheese", brand: "Fritos", color: "#B5651D" },
  { id: "fritos-honeybbq", name: "Honey BBQ Twists", brand: "Fritos", color: "#A0522D" },
  { id: "sunchips-original", name: "Original", brand: "Sun Chips", color: "#E8C547" },
  { id: "sunchips-salsa", name: "Garden Salsa", brand: "Sun Chips", color: "#C0392B" },
  { id: "kettle-saltvinegar", name: "Sea Salt & Vinegar", brand: "Kettle Brand", color: "#2E86AB" },
  { id: "kettle-jalapeno", name: "Jalapeño", brand: "Kettle Brand", color: "#4F7942" },
  { id: "capecod-saltvinegar", name: "Sea Salt & Vinegar", brand: "Cape Cod", color: "#2E86AB" },
  { id: "capecod-waffle", name: "Waffle Cut Sea Salt", brand: "Cape Cod", color: "#00558C" },
  { id: "utz-saltvinegar", name: "Salt & Vinegar", brand: "Utz", color: "#2E86AB" },
  { id: "utz-cheeseballs", name: "Cheese Balls", brand: "Utz", color: "#F2A900" },
  { id: "herrs", name: "Original", brand: "Herr's", color: "#D6001C" },
  { id: "herrs-saltvinegar", name: "Salt & Vinegar", brand: "Herr's", color: "#2E86AB" },
  { id: "wise-cheezdoodles", name: "Cheez Doodles", brand: "Wise", color: "#F58220" },
  { id: "olddutch", name: "Original", brand: "Old Dutch", color: "#E2231A" },
  { id: "jays", name: "Original", brand: "Jays", color: "#C8102E" },
  { id: "bettermade", name: "Original", brand: "Better Made", color: "#1F6FAF" },
  { id: "grippos", name: "BBQ", brand: "Grippo's", color: "#B7410E" },
  { id: "middleswarth", name: "Original", brand: "Middleswarth", color: "#C8102E" },
  { id: "goldenflake", name: "Original", brand: "Golden Flake", color: "#E8B500" },
  { id: "martins", name: "Kettle Cook'd", brand: "Martin's", color: "#2C5F2D" },
  { id: "dirty", name: "Original", brand: "Dirty", color: "#8B5A2B" },
  { id: "zapps-original", name: "Original", brand: "Zapp's", color: "#5B2A86" },
  { id: "route11", name: "Sweet Potato", brand: "Route 11", color: "#D2691E" },
  { id: "boulder", name: "Avocado Oil Sea Salt", brand: "Boulder Canyon", color: "#6B8E23" },
  { id: "deepriver", name: "Sea Salt", brand: "Deep River", color: "#2C5F2D" },
  { id: "tims", name: "Original", brand: "Tim's Cascade", color: "#1F6FAF" },
  { id: "uglies", name: "Kettle Cooked", brand: "UGLIES", color: "#8B5A2B" },
  { id: "ontheborder", name: "Café Style", brand: "On The Border", color: "#B5651D" },
  { id: "garden-of-eatin", name: "Blue Corn", brand: "Garden of Eatin'", color: "#3B5BA5" },
  { id: "latejuly", name: "Sea Salt", brand: "Late July", color: "#2E8B57" },
  { id: "siete", name: "Grain Free Nacho", brand: "Siete", color: "#D2691E" },
  { id: "beanitos", name: "Black Bean", brand: "Beanitos", color: "#3A3A3A" },
  { id: "quest", name: "Nacho Protein Chips", brand: "Quest", color: "#2C2C2C" },
  { id: "popcorners", name: "Sea Salt", brand: "PopCorners", color: "#E8C547" },
  { id: "hippeas", name: "Vegan White Cheddar", brand: "Hippeas", color: "#7CB342" },
  { id: "veggie-straws", name: "Garden Veggie Straws", brand: "Sensible Portions", color: "#E07B39" },
  { id: "harvest-snaps", name: "Lightly Salted", brand: "Harvest Snaps", color: "#6B8E23" },
  { id: "bare-apple", name: "Apple Chips", brand: "Bare", color: "#C03A2B" },
  { id: "terra-sweetpotato", name: "Sweet Potato", brand: "Terra", color: "#D2691E" },
  { id: "takis-blue", name: "Blue Heat", brand: "Takis", color: "#2E4FA3" },
  { id: "sabritas", name: "Adobadas", brand: "Sabritas", color: "#C0392B" },
  { id: "andycapp", name: "Hot Fries", brand: "Andy Capp's", color: "#E04A1F" },
  { id: "chesters-fries", name: "Flamin' Hot Fries", brand: "Chester's", color: "#C1272D" },
  { id: "walkers-cheeseonion", name: "Cheese & Onion", brand: "Walkers", color: "#1E73BE" },
  { id: "walkers-readysalted", name: "Ready Salted", brand: "Walkers", color: "#E2231A" },
  { id: "hula-hoops", name: "Original", brand: "Hula Hoops", color: "#E60000" },
  { id: "monster-munch", name: "Pickled Onion", brand: "Monster Munch", color: "#5B8C5A" },
  { id: "wotsits", name: "Really Cheesy", brand: "Wotsits", color: "#F58220" },
  { id: "pringles-paprika", name: "Paprika", brand: "Pringles", color: "#C8102E" },
  { id: "calbee-shrimp", name: "Shrimp Chips", brand: "Calbee", color: "#F5A9B8" },
  { id: "piknik", name: "Shoestring", brand: "Pik-Nik", color: "#E8B500" },
  { id: "popchips-bbq", name: "Barbeque", brand: "Popchips", color: "#B7410E" },
  { id: "tims-jalapeno", name: "Jalapeño", brand: "Tim's Cascade", color: "#4F7942" },
  { id: "tims-saltvinegar", name: "Sea Salt & Vinegar", brand: "Tim's Cascade", color: "#5BA0C4" },
  { id: "tims-honeybbq", name: "Honey BBQ", brand: "Tim's Cascade", color: "#C8761B" },
  { id: "tims-cheddarsourcream", name: "Cheddar & Sour Cream", brand: "Tim's Cascade", color: "#E0A526" },
  { id: "tims-wasabi", name: "Wasabi", brand: "Tim's Cascade", color: "#7CB518" },
  { id: "tims-lightlysalted", name: "Lightly Salted", brand: "Tim's Cascade", color: "#8FB8DE" },
  { id: "capecod-mesquite", name: "Sweet Mesquite Barbeque", brand: "Cape Cod", color: "#8B3A1E" },
  { id: "capecod-scno", name: "Sour Cream & Onion", brand: "Cape Cod", color: "#3C9D6E" },
  { id: "capecod-pepper", name: "Sea Salt & Cracked Pepper", brand: "Cape Cod", color: "#4A4A4A" },
  { id: "capecod-jalapeno", name: "Sweet & Spicy Jalapeño", brand: "Cape Cod", color: "#6BA539" },
  { id: "capecod-russet", name: "Dark Russet", brand: "Cape Cod", color: "#6B4226" },
  { id: "capecod-whitecheddar", name: "Aged White Cheddar & Sour Cream", brand: "Cape Cod", color: "#E8D9A0" },
  { id: "capecod-waves", name: "Waves Original Sea Salt", brand: "Cape Cod", color: "#0A6CA8" },
  { id: "capecod-waves-cheddar", name: "Waves White Cheddar & Sour Cream", brand: "Cape Cod", color: "#D9C77E" },
  { id: "capecod-waves-bbq", name: "Waves Honey BBQ", brand: "Cape Cod", color: "#A0522D" },
  { id: "hawaiian-mauionion", name: "Sweet Maui Onion", brand: "Hawaiian", color: "#7E5AA2" },
];

const START_ELO = 1500;
const K = 32;

/* contrast helper: pick black/white text for a given hex bg */
function readableText(hex) {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const L = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return L > 0.6 ? "#1a120b" : "#fff6e2";
}

function expected(a, b) {
  return 1 / (1 + Math.pow(10, (b - a) / 400));
}

/* every chip defaults to a fresh rating until the DB says otherwise */
function freshRatings() {
  const r = {};
  CHIPS.forEach((c) => (r[c.id] = { rating: START_ELO, wins: 0, losses: 0 }));
  return r;
}

/* pick two distinct chips; lean toward the least-played for coverage */
function pickPair(ratings, avoid = []) {
  const played = CHIPS.map((c) => ({
    c,
    n: (ratings[c.id]?.wins || 0) + (ratings[c.id]?.losses || 0),
  }));
  const minN = Math.min(...played.map((p) => p.n));
  const pool = played.filter((p) => p.n <= minN + 2).map((p) => p.c);
  const source = pool.length >= 2 ? pool : CHIPS;

  let a, b, guard = 0;
  do {
    a = source[Math.floor(Math.random() * source.length)];
    b = CHIPS[Math.floor(Math.random() * CHIPS.length)];
    guard++;
  } while ((a.id === b.id || avoid.includes(a.id) || avoid.includes(b.id)) && guard < 60);
  if (a.id === b.id) b = CHIPS.find((c) => c.id !== a.id);
  return Math.random() < 0.5 ? [a, b] : [b, a];
}

export default function ChipArena() {
  const [ratings, setRatings] = useState(null);   // { id: {rating,wins,losses} }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pair, setPair] = useState(null);
  const [tab, setTab] = useState("arena");
  const [result, setResult] = useState(null);     // {winnerId, loserId, dW, dL}
  const [locked, setLocked] = useState(false);
  const ratingsRef = useRef(null);
  ratingsRef.current = ratings;

  const applyRows = useCallback((rows) => {
    const merged = freshRatings();
    (rows || []).forEach((row) => {
      if (merged[row.id]) {
        merged[row.id] = { rating: row.rating, wins: row.wins, losses: row.losses };
      }
    });
    return merged;
  }, []);

  /* load ratings from Supabase on mount */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data, error } = await supabase.from("chips").select("id,rating,wins,losses");
        if (error) throw error;
        if (!alive) return;
        const merged = applyRows(data);
        setRatings(merged);
        setPair(pickPair(merged));
      } catch (e) {
        if (!alive) return;
        setError(e.message || "Could not reach the database.");
        const merged = freshRatings();
        setRatings(merged);
        setPair(pickPair(merged));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [applyRows]);

  /* live updates: refresh a chip whenever anyone votes (optional —
     requires Realtime enabled on the `chips` table in Supabase) */
  useEffect(() => {
    let channel;
    try {
      channel = supabase
        .channel("chips-live")
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "chips" },
          (payload) => {
            const row = payload.new;
            setRatings((prev) =>
              prev
                ? { ...prev, [row.id]: { rating: row.rating, wins: row.wins, losses: row.losses } }
                : prev
            );
          }
        )
        .subscribe();
    } catch (e) {
      /* realtime not enabled — app still works, just no live sync */
    }
    return () => { if (channel) supabase.removeChannel(channel); };
  }, []);

  const vote = useCallback(async (winnerId, loserId) => {
    if (locked || !ratingsRef.current) return;
    setLocked(true);

    const before = ratingsRef.current;
    const W = before[winnerId];
    const L = before[loserId];
    const eW = expected(W.rating, L.rating);
    const dW = Math.round(K * (1 - eW));
    const dL = Math.round(K * (0 - (1 - eW)));

    // optimistic update for snappy feedback
    const optimistic = {
      ...before,
      [winnerId]: { rating: W.rating + dW, wins: W.wins + 1, losses: W.losses },
      [loserId]: { rating: L.rating + dL, wins: L.wins, losses: L.losses + 1 },
    };
    setRatings(optimistic);
    setResult({ winnerId, loserId, dW, dL });

    // authoritative, atomic update on the server
    try {
      const { data, error } = await supabase.rpc("apply_vote", {
        winner: winnerId,
        loser: loserId,
      });
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        setRatings((prev) => ({
          ...prev,
          [winnerId]: { rating: row.winner_rating, wins: prev[winnerId].wins, losses: prev[winnerId].losses },
          [loserId]: { rating: row.loser_rating, wins: prev[loserId].wins, losses: prev[loserId].losses },
        }));
      }
    } catch (e) {
      // roll back the optimistic update on failure
      setRatings(before);
      setError("Vote didn't save — check your connection.");
    }

    setTimeout(() => {
      setResult(null);
      setLocked(false);
      setError(null);
      setPair((p) => pickPair(ratingsRef.current || optimistic, p ? [p[0].id, p[1].id] : []));
    }, 1150);
  }, [locked]);

  /* skip: new matchup, no vote recorded (e.g. you've never tried one) */
  const skip = useCallback(() => {
    if (locked) return;
    setResult(null);
    setPair((p) => pickPair(ratingsRef.current || freshRatings(), p ? [p[0].id, p[1].id] : []));
  }, [locked]);

  /* keyboard: ← / → to vote, ↓ or space to skip */
  useEffect(() => {
    const onKey = (e) => {
      if (tab !== "arena" || !pair || locked) return;
      if (e.key === "ArrowLeft") vote(pair[0].id, pair[1].id);
      if (e.key === "ArrowRight") vote(pair[1].id, pair[0].id);
      if (e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); skip(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, pair, locked, vote, skip]);

  const ranked = ratings
    ? [...CHIPS]
        .map((c) => ({ ...c, ...ratings[c.id] }))
        .sort((a, b) => b.rating - a.rating)
    : [];
  const totalVotes = ranked.reduce((sum, c) => sum + (c.wins || 0), 0);
  const maxRating = ranked.length ? ranked[0].rating : START_ELO;
  const minRating = ranked.length ? ranked[ranked.length - 1].rating : START_ELO;

  return (
    <div className="ca-root">
      <style>{CSS}</style>
      <div className="ca-grain" />

      <header className="ca-head">
        <div className="ca-title">
          <span className="ca-logo">CHIP<em>ARENA</em></span>
          <span className="ca-sub">vote · clash · crown the king of the snack aisle</span>
        </div>
        <nav className="ca-nav">
          <button className={tab === "arena" ? "on" : ""} onClick={() => setTab("arena")}>Arena</button>
          <button className={tab === "ladder" ? "on" : ""} onClick={() => setTab("ladder")}>Ladder</button>
        </nav>
      </header>

      {error && <div className="ca-error">{error}</div>}

      {loading && (
        <div className="ca-loading">
          <div className="ca-spin" />
          <p>opening the bag…</p>
        </div>
      )}

      {!loading && tab === "arena" && pair && (
        <main className="ca-arena">
          <p className="ca-prompt">Which one are you reaching for?</p>
          <div className="ca-board">
            <ChipCard
              chip={pair[0]}
              side="left"
              onVote={() => vote(pair[0].id, pair[1].id)}
              result={result}
              disabled={locked}
              hot={result && result.winnerId === pair[0].id}
              cold={result && result.loserId === pair[0].id}
            />
            <div className="ca-vs"><span>VS</span></div>
            <ChipCard
              chip={pair[1]}
              side="right"
              onVote={() => vote(pair[1].id, pair[0].id)}
              result={result}
              disabled={locked}
              hot={result && result.winnerId === pair[1].id}
              cold={result && result.loserId === pair[1].id}
            />
          </div>
          <button className="ca-skip" onClick={skip} disabled={locked}>
            Skip — haven't tried one of these
          </button>
          <div className="ca-meta">
            <span><b>{totalVotes.toLocaleString()}</b> votes cast</span>
            <span className="ca-hint">tip: tap a bag (← / →) · skip with ↓</span>
          </div>
        </main>
      )}

      {!loading && tab === "ladder" && (
        <main className="ca-ladder">
          <div className="ca-ladder-head">
            <h2>The Ladder</h2>
            <span className="ca-total">{totalVotes.toLocaleString()} votes</span>
          </div>
          <ol className="ca-list">
            {ranked.map((c, i) => {
              const games = c.wins + c.losses;
              const pct = maxRating === minRating ? 0.5
                : (c.rating - minRating) / (maxRating - minRating);
              return (
                <li key={c.id} className="ca-row" style={{ "--clr": c.color }}>
                  <span className="ca-rank">{i + 1}</span>
                  <span className="ca-chip" style={{ background: c.color, color: readableText(c.color) }}>
                    {c.brand}
                  </span>
                  <span className="ca-names">
                    <b>{c.brand}</b> <em>{c.name}</em>
                    <span className="ca-wl">{c.wins}W · {c.losses}L · {games} games</span>
                  </span>
                  <span className="ca-barwrap"><span className="ca-bar" style={{ width: `${18 + pct * 82}%` }} /></span>
                  <span className="ca-elo">{Math.round(c.rating)}</span>
                </li>
              );
            })}
          </ol>
        </main>
      )}

      <footer className="ca-foot">
        Elo starts at {START_ELO}. Ratings are <b>shared</b> — every visitor's votes feed the same ladder.
      </footer>
    </div>
  );
}

function ChipCard({ chip, side, onVote, result, disabled, hot, cold }) {
  const txt = readableText(chip.color);
  return (
    <button
      className={`ca-card ${side} ${hot ? "hot" : ""} ${cold ? "cold" : ""}`}
      style={{ "--clr": chip.color, "--txt": txt }}
      onClick={onVote}
      disabled={disabled}
      aria-label={`Vote for ${chip.brand} ${chip.name}`}
    >
      <div className="ca-bag">
        <div className="ca-sheen" />
        <div className="ca-bag-top">{chip.brand}</div>
        <div className="ca-bag-name">{chip.name}</div>
        <div className="ca-bag-tag">CHIPS · NET WT.</div>
      </div>
      {hot && <div className="ca-delta win">+{result.dW}</div>}
      {cold && <div className="ca-delta lose">{result.dL}</div>}
      <span className="ca-pick">PICK</span>
    </button>
  );
}

const CSS = `
.ca-root{
  --bg:#15100c; --bg2:#1f1813; --cream:#f6ead0; --muted:#b39e7e;
  --gold:#f2b705; --red:#e63420; --green:#57d36a; --line:#3a2e22;
  position:relative; min-height:100%; width:100%;
  background:
    radial-gradient(1200px 600px at 50% -10%, #3a2c1c 0%, transparent 60%),
    radial-gradient(900px 500px at 50% 120%, #2a1d12 0%, transparent 55%),
    var(--bg);
  color:var(--cream);
  font-family:'Hanken Grotesk',sans-serif;
  overflow:hidden; padding:0 18px 0;
  box-sizing:border-box;
}
.ca-root *{box-sizing:border-box;}
.ca-grain{
  position:fixed; inset:0; pointer-events:none; opacity:.05; z-index:50;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

.ca-head{
  display:flex; align-items:flex-end; justify-content:space-between;
  gap:16px; flex-wrap:wrap; padding:26px 4px 18px; max-width:980px; margin:0 auto;
  border-bottom:2px solid var(--line);
}
.ca-title{display:flex; flex-direction:column; gap:4px;}
.ca-logo{
  font-family:'Bungee',cursive; font-size:34px; letter-spacing:1px; line-height:.9;
  color:var(--gold); text-shadow:3px 3px 0 var(--red);
}
.ca-logo em{font-style:normal; color:var(--cream);}
.ca-sub{font-size:12.5px; color:var(--muted); letter-spacing:1.5px; text-transform:uppercase;}
.ca-nav{display:flex; gap:8px;}
.ca-nav button{
  font-family:'Space Mono',monospace; font-size:13px; letter-spacing:1px;
  background:transparent; color:var(--muted); border:2px solid var(--line);
  padding:9px 16px; border-radius:999px; cursor:pointer; transition:.18s; text-transform:uppercase;
}
.ca-nav button:hover{color:var(--cream); border-color:var(--muted);}
.ca-nav button.on{background:var(--gold); color:#1a120b; border-color:var(--gold);}

.ca-error{
  max-width:700px; margin:14px auto 0; padding:10px 14px; border-radius:10px;
  background:#2a1714; border:1px solid #5a2b22; color:#ff9b8a;
  font-family:'Space Mono',monospace; font-size:12.5px; text-align:center;
}

.ca-loading{display:flex; flex-direction:column; align-items:center; gap:14px; padding:120px 0; color:var(--muted);}
.ca-spin{width:46px; height:46px; border-radius:50%; border:4px solid var(--line); border-top-color:var(--gold); animation:spin 1s linear infinite;}
@keyframes spin{to{transform:rotate(360deg);}}

.ca-arena{max-width:980px; margin:0 auto; padding-top:30px; text-align:center;}
.ca-prompt{
  font-family:'Bungee',cursive; font-size:clamp(18px,3.4vw,30px); margin:0 0 22px;
  color:var(--cream); letter-spacing:.5px;
}
.ca-board{display:flex; align-items:center; justify-content:center; gap:14px;}

.ca-card{
  position:relative; flex:1 1 0; max-width:330px; border:none; background:none;
  cursor:pointer; padding:0; outline:none; transition:transform .18s ease;
  animation:drop .5s cubic-bezier(.2,.9,.25,1) both;
}
.ca-card.left{animation-delay:.02s;} .ca-card.right{animation-delay:.1s;}
@keyframes drop{from{opacity:0; transform:translateY(22px) scale(.95);} to{opacity:1; transform:none;}}
.ca-card:not(:disabled):hover{transform:translateY(-8px) scale(1.025);}
.ca-card:not(:disabled):hover .ca-pick{opacity:1; transform:translateY(0);}
.ca-card.hot{transform:translateY(-10px) scale(1.05); z-index:3;}
.ca-card.cold{transform:scale(.93); filter:grayscale(.7) brightness(.6);}

.ca-bag{
  position:relative; border-radius:18px; padding:34px 18px 26px;
  min-height:240px; display:flex; flex-direction:column; justify-content:center; gap:8px;
  background:
    linear-gradient(160deg, color-mix(in srgb, var(--clr) 92%, white) 0%, var(--clr) 45%, color-mix(in srgb, var(--clr) 78%, black) 100%);
  color:var(--txt);
  border:3px solid rgba(0,0,0,.25);
  box-shadow:0 18px 40px rgba(0,0,0,.45), inset 0 2px 0 rgba(255,255,255,.25);
  overflow:hidden;
}
.ca-sheen{
  position:absolute; inset:0;
  background:linear-gradient(115deg, transparent 30%, rgba(255,255,255,.32) 46%, rgba(255,255,255,.05) 54%, transparent 70%);
  mix-blend-mode:screen; pointer-events:none;
}
.ca-bag::after{
  content:""; position:absolute; inset:0;
  background-image:radial-gradient(rgba(0,0,0,.14) 1px, transparent 1.4px);
  background-size:7px 7px; opacity:.4; pointer-events:none;
}
.ca-bag-top{font-family:'Bungee',cursive; font-size:clamp(22px,4.4vw,34px); line-height:1; letter-spacing:.5px;}
.ca-bag-name{font-size:clamp(15px,2.6vw,20px); font-weight:800; opacity:.92;}
.ca-bag-tag{font-family:'Space Mono',monospace; font-size:10.5px; letter-spacing:2px; opacity:.6; margin-top:6px;}

.ca-pick{
  position:absolute; left:50%; bottom:-14px; transform:translate(-50%,8px);
  font-family:'Space Mono',monospace; font-size:11px; letter-spacing:3px; font-weight:700;
  background:var(--cream); color:#1a120b; padding:5px 16px; border-radius:999px;
  opacity:0; transition:.18s; box-shadow:0 6px 14px rgba(0,0,0,.4);
}

.ca-delta{
  position:absolute; top:-12px; right:10px; font-family:'Space Mono',monospace; font-weight:700;
  font-size:18px; padding:4px 12px; border-radius:999px; animation:pop .4s ease both;
}
.ca-delta.win{background:var(--green); color:#06270d;}
.ca-delta.lose{background:#2a2018; color:#ff8b7a; border:1px solid #5a3b30;}
@keyframes pop{from{opacity:0; transform:translateY(8px) scale(.7);} to{opacity:1; transform:none;}}

.ca-vs{flex:0 0 auto; position:relative;}
.ca-vs span{
  font-family:'Bungee',cursive; font-size:clamp(16px,3vw,24px);
  display:grid; place-items:center; width:62px; height:62px; border-radius:50%;
  background:var(--bg2); color:var(--gold); border:3px solid var(--gold);
  box-shadow:0 0 0 6px var(--bg), 0 8px 20px rgba(0,0,0,.5);
}

.ca-meta{
  display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;
  max-width:700px; margin:30px auto 0; padding-top:16px; border-top:1px dashed var(--line);
  font-family:'Space Mono',monospace; font-size:12.5px; color:var(--muted);
}
.ca-meta b{color:var(--gold); font-size:15px;}
.ca-hint{opacity:.7;}
.ca-skip{
  display:inline-flex; align-items:center; gap:8px; margin:26px auto 0;
  font-family:'Space Mono',monospace; font-size:12.5px; letter-spacing:.5px;
  background:transparent; color:var(--muted); border:1px dashed var(--line);
  padding:10px 18px; border-radius:999px; cursor:pointer; transition:.18s;
}
.ca-skip:hover:not(:disabled){color:var(--cream); border-color:var(--muted); border-style:solid;}
.ca-skip:disabled{opacity:.4; cursor:default;}

/* ladder */
.ca-ladder{max-width:760px; margin:0 auto; padding-top:26px;}
.ca-ladder-head{display:flex; align-items:baseline; justify-content:space-between;}
.ca-ladder-head h2{font-family:'Bungee',cursive; font-size:26px; color:var(--cream); margin:0;}
.ca-total{font-family:'Space Mono',monospace; font-size:12px; color:var(--muted);}
.ca-list{list-style:none; margin:18px 0 0; padding:0; display:flex; flex-direction:column; gap:7px;}
.ca-row{
  display:grid; grid-template-columns:30px 56px 1fr 120px 60px; align-items:center; gap:12px;
  background:var(--bg2); border:1px solid var(--line); border-radius:12px; padding:10px 14px;
  border-left:4px solid var(--clr);
}
.ca-rank{font-family:'Bungee',cursive; font-size:16px; color:var(--muted); text-align:center;}
.ca-row:nth-child(1) .ca-rank{color:var(--gold);}
.ca-row:nth-child(2) .ca-rank{color:#d9d9d9;}
.ca-row:nth-child(3) .ca-rank{color:#cd7f32;}
.ca-chip{
  font-size:10px; font-weight:800; text-align:center; padding:8px 4px; border-radius:7px;
  text-transform:uppercase; letter-spacing:.3px; line-height:1.1; overflow:hidden;
}
.ca-names{display:flex; flex-direction:column; line-height:1.25; min-width:0;}
.ca-names b{font-weight:800;}
.ca-names em{font-style:normal; color:var(--muted); font-size:13px;}
.ca-wl{font-family:'Space Mono',monospace; font-size:10.5px; color:#8a7a5e; margin-top:2px;}
.ca-barwrap{height:9px; background:#0f0b08; border-radius:999px; overflow:hidden;}
.ca-bar{display:block; height:100%; background:linear-gradient(90deg, var(--clr), color-mix(in srgb,var(--clr) 60%, var(--gold))); border-radius:999px; transition:width .5s ease;}
.ca-elo{font-family:'Space Mono',monospace; font-weight:700; font-size:18px; color:var(--gold); text-align:right;}

.ca-foot{
  max-width:760px; margin:34px auto 22px; padding-top:14px; border-top:1px solid var(--line);
  font-size:11.5px; color:#7d6e54; text-align:center;
}
.ca-foot b{color:var(--muted);}

@media(max-width:620px){
  .ca-board{flex-direction:column; gap:10px;}
  .ca-card{max-width:100%; width:100%;}
  .ca-vs span{width:48px; height:48px;}
  .ca-row{grid-template-columns:24px 1fr 56px; row-gap:6px;}
  .ca-chip{display:none;}
  .ca-barwrap{grid-column:1 / -1;}
}
`;
