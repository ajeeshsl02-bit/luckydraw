
import { useState, useEffect, useRef, useCallback } from "react";
import * as XLSX from "xlsx";
import "./App.css";

const FAST_SPEED = 15;

const secureRandomInt = (max) => {
  if (max <= 0) return 0;

  if (window.crypto && window.crypto.getRandomValues) {
    const range = 0x100000000;
    const limit = Math.floor(range / max) * max;
    const array = new Uint32Array(1);
    let value;

    do {
      window.crypto.getRandomValues(array);
      value = array[0];
    } while (value >= limit);

    return value % max;
  }

  return Math.floor(Math.random() * max);
};

const shuffleList = (list) => {
  const arr = [...list];

  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  return arr;
};

const makeShuffledDeck = (min, max, excluded = []) => {
  const excludedSet = new Set(excluded);
  const numbers = [];

  for (let i = min; i <= max; i++) {
    if (!excludedSet.has(i)) numbers.push(i);
  }

  return shuffleList(numbers);
};

function App() {
  const [start, setStart] = useState("1");
  const [end, setEnd] = useState("10000");
  const [totalPrizes, setTotalPrizes] = useState("51");

  const [winners, setWinners] = useState([]);
  const [current, setCurrent] = useState(null);

  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState("READY TO DRAW");
  const [showCelebration, setShowCelebration] = useState(false);

  const timerRef = useRef(null);
  const winnersRef = useRef([]);
  const deckRef = useRef([]);
  const deckPosRef = useRef(0);
  const runningRef = useRef(false);

  const nextSpinNumber = (min, max) => {
    if (deckPosRef.current >= deckRef.current.length) {
      deckRef.current = makeShuffledDeck(
        min,
        max,
        winnersRef.current
      );
      deckPosRef.current = 0;
    }

    if (deckRef.current.length === 0) return null;

    const number = deckRef.current[deckPosRef.current];
    deckPosRef.current++;

    return number;
  };

  // STOP DRAW: Select winner
  const finishDraw = useCallback(() => {
    if (!runningRef.current) return;

    clearTimeout(timerRef.current);

    runningRef.current = false;
    setRunning(false);

    const min = Number(start);
    const max = Number(end);

    const alreadyWon = new Set(winnersRef.current);
    const available = [];

    for (let i = min; i <= max; i++) {
      if (!alreadyWon.has(i)) {
        available.push(i);
      }
    }

    if (available.length === 0) {
      setStatus("ALL NUMBERS COMPLETED");
      return;
    }

    const winningNumber =
      available[secureRandomInt(available.length)];

    const updatedWinners = [
      ...winnersRef.current,
      winningNumber
    ];

    winnersRef.current = updatedWinners;

    setWinners(updatedWinners);
    setCurrent(winningNumber);

    setShowCelebration(true);
    setStatus("WINNER SELECTED!");

  }, [start, end]);

  // Switch OFF: Stop shuffling without selecting winner
  const stopShuffling = () => {
    if (!runningRef.current) return;

    clearTimeout(timerRef.current);

    runningRef.current = false;
    setRunning(false);

    setShowCelebration(false);
    setStatus("SHUFFLING STOPPED");
  };

  // Switch ON: Start shuffling
  const startShuffling = () => {
    if (runningRef.current) return;

    const min = Number(start);
    const max = Number(end);
    const prizeLimit = Number(totalPrizes);

    if (
      !Number.isInteger(min) ||
      !Number.isInteger(max) ||
      !Number.isInteger(prizeLimit) ||
      min < 0 ||
      max <= min ||
      prizeLimit <= 0
    ) {
      alert("Please enter valid draw settings.");
      return;
    }

    if (prizeLimit > max - min + 1) {
      alert("Total prizes cannot exceed the number range.");
      return;
    }

    if (winnersRef.current.length >= prizeLimit) {
      alert("All prizes have been completed!");
      return;
    }

    const remainingCount =
      max - min + 1 - winnersRef.current.length;

    if (remainingCount <= 0) {
      alert("No numbers remaining.");
      return;
    }

    deckRef.current = makeShuffledDeck(
      min,
      max,
      winnersRef.current
    );

    deckPosRef.current = 0;

    runningRef.current = true;

    setRunning(true);
    setShowCelebration(false);
    setStatus("DRAW IN PROGRESS...");

    const tick = () => {
      if (!runningRef.current) return;

      const number = nextSpinNumber(min, max);

      if (number !== null) {
        setCurrent(number);
      }

      timerRef.current = setTimeout(tick, FAST_SPEED);
    };

    tick();
  };

  // Spacebar: STOP DRAW only
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.code !== "Space" || event.repeat) return;

      const target = event.target;

      if (
        target &&
        (
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable
        )
      ) {
        return;
      }

      if (runningRef.current) {
        event.preventDefault();
        finishDraw();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [finishDraw]);

  // Timer cleanup
  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      runningRef.current = false;
    };
  }, []);

  // Reset
  const resetDraw = () => {
    clearTimeout(timerRef.current);

    runningRef.current = false;
    winnersRef.current = [];
    deckRef.current = [];
    deckPosRef.current = 0;

    setRunning(false);
    setWinners([]);
    setCurrent(null);
    setShowCelebration(false);
    setStatus("READY TO DRAW");

    setStart("1");
    setEnd("10000");
    setTotalPrizes("51");
  };

  // Excel download
  const downloadExcel = () => {
    if (winners.length === 0) {
      alert("No winners available!");
      return;
    }

    const data = winners.map((number, index) => ({
      "Prize Number": index + 1,
      "Winning Number": number
    }));

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
      workbook,
      worksheet,
      "Lucky Draw Winners"
    );

    XLSX.writeFile(workbook, "LuckyDraw_Winners.xlsx");
  };

  return (
    <div className="page">
      <div className="draw-card">

        {/* UPDATED HEADER */}
        <header className="header">
          <div className="brand">
            <img
              src="/logo.png"
              alt="Thanaloram Logo"
              className="logo"
            />

            <div className="brand-text">
              <div className="society-name">
                THANALORAM CHARITABLE SOCIETY
              </div>

              <h1>LUCKY DRAW 2026</h1>
            </div>
          </div>
        </header>

        {/* SETTINGS */}
        <div className="settings">
          <div className="setting-item">
            <label>START NUMBER</label>
            <input
              type="number"
              value={start}
              disabled={running || winners.length > 0}
              onChange={(e) => setStart(e.target.value)}
            />
          </div>

          <div className="setting-item">
            <label>END NUMBER</label>
            <input
              type="number"
              value={end}
              disabled={running || winners.length > 0}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>

          <div className="setting-item">
            <label>TOTAL PRIZES</label>
            <input
              type="number"
              value={totalPrizes}
              disabled={running || winners.length > 0}
              onChange={(e) => setTotalPrizes(e.target.value)}
            />
          </div>
        </div>

        {/* MAIN TWO-COLUMN LAYOUT */}
        <div className="layout">

          {/* LEFT DRAW AREA */}
          <div className="left">

            <div
              className={`number-display ${
                running ? "spinning" : ""
              } ${
                showCelebration ? "winner-selected" : ""
              }`}
            >
              <div className="number-label">
                LUCKY NUMBER
              </div>

              <div className="number">
                {current !== null ? current : "00000"}
              </div>

              <div className="status">
                {status}
              </div>

              {/* POPCORN CELEBRATION */}
              {showCelebration && (
                <div
                  className="celebration"
                  key={winners.length}
                  aria-hidden="true"
                >
                  {Array.from({ length: 55 }, (_, i) => (
                    <span
                      className="popcorn-piece"
                      key={"pop-" + i}
                      style={{
                        "--x": ((i * 37 + 7) % 100) + "%",
                        "--delay": ((i % 8) * 0.035) + "s",
                        "--rotation": (i * 47) + "deg"
                      }}
                    >
                      {i % 4 === 0
                        ? "✦"
                        : i % 4 === 1
                        ? "●"
                        : i % 4 === 2
                        ? "✧"
                        : "★"}
                    </span>
                  ))}

                  {Array.from({ length: 16 }, (_, i) => (
                    <span
                      className="celebration-star"
                      key={"star-" + i}
                      style={{
                        "--x": ((i * 29 + 11) % 95) + "%",
                        "--delay": ((i % 5) * 0.07) + "s"
                      }}
                    >
                      ★
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* CONTROLS */}
            <div className="controls">

              {running && (
                <button
                  className="stop-btn"
                  onClick={finishDraw}
                >
                  STOP DRAW
                </button>
              )}

              <label className="shuffle-switch">
                <input
                  type="checkbox"
                  checked={running}
                  onChange={(e) => {
                    if (e.target.checked) {
                      startShuffling();
                    } else {
                      stopShuffling();
                    }
                  }}
                />

                <span className="switch-slider"></span>

                <span className="switch-text">
                  SHUFFLING
                </span>

                <span
                  className={`switch-status ${
                    running ? "on" : "off"
                  }`}
                >
                  {running ? "ON" : "OFF"}
                </span>
              </label>

            </div>

            <p className="keyboard-hint">
              PRESS SPACEBAR TO SELECT WINNER
            </p>

          </div>

          {/* RIGHT WINNERS PANEL */}
          <div className="right">

            <div className="winner-heading">
              <h2>WINNERS LIST</h2>
              <span>
                {winners.length} / {totalPrizes}
              </span>
            </div>

            <div className="winner-list">
              {winners.length === 0 ? (
                <p className="empty">
                  Winners will appear here
                </p>
              ) : (
                winners.map((number, index) => (
                  <div
                    className="winner"
                    key={number + "-" + index}
                  >
                    <span>{index + 1}</span>
                    <strong>{number}</strong>
                  </div>
                ))
              )}
            </div>

            <button
              className="save-btn"
              onClick={downloadExcel}
              disabled={winners.length === 0}
            >
              SAVE WINNERS EXCEL
            </button>

            <button
              className="reset-btn"
              onClick={resetDraw}
            >
              RESET DRAW
            </button>

          </div>
        </div>

      </div>
    </div>
  );
}

export default App;
