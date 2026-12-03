import { useState, useEffect, useRef, useCallback } from "react";
import * as XLSX from "xlsx";
import "./App.css";

const FAST_SPEED = 15;

// ALL 51 PRIZES IN THE SAME ORDER
const prizeItems = [
  "TVS Jupiter Scooter",
  "LED TV",
  "Table Top Grinder",
  "Induction Stove",
  "Smart Phone",
  "Ceiling Fan",
  "Smart Watch",
  "Idli Maker",
  "Bluetooth Speaker",
  "Airpod",
  "Iron Box",
  "Casserole Set",
  "Pressure Cooker",
  "Non-stick Tawa",
  "Pedestal Fan",
  "Smart Watch",
  "Iron Box",
  "Electric Kettle",
  "Ceiling Fan",
  "Mixer Grinder",
  "Idli Maker",
  "Electric Kettle",
  "Smart Watch",
  "Electric Egg Boiler",
  "Electric Kettle",
  "Vegetable Chopper",
  "Bluetooth Speaker",
  "Smart Mop",
  "Electric Kettle",
  "Modular Drawer",
  "Milk Cooker",
  "Smart Watch",
  "Ceiling Fan",
  "Non-stick Tawa",
  "Home Theatre",
  "Idiyappam Maker",
  "Casserole Set",
  "Pressure Cooker",
  "Electric Egg Boiler",
  "Iron Box",
  "Mug with Lid Set",
  "Bluetooth Speaker",
  "Idiyappam Maker",
  "Electric Kettle",
  "Gas Stove",
  "Smart Watch",
  "Ceiling Fan",
  "Non-stick Tawa",
  "Iron Box",
  "Coffee Maker",
  "Gold Coin"
];

// PRIZE RANK
const getPrizeRank = (index) => {
  if (index === 0) return "FIRST PRIZE";
  if (index === 1) return "SECOND PRIZE";
  if (index === 2) return "THIRD PRIZE";

  const number = index + 1;
  const suffix =
    number % 100 >= 11 && number % 100 <= 13
      ? "TH"
      : number % 10 === 1
      ? "ST"
      : number % 10 === 2
      ? "ND"
      : number % 10 === 3
      ? "RD"
      : "TH";

  return `${number}${suffix} PRIZE`;
};

const getPrizeName = (index) =>
  prizeItems[index] || "Prize not assigned";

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

  // WINNER LIST AUTO SCROLL
  const winnerListRef = useRef(null);

  useEffect(() => {
    const list = winnerListRef.current;

    if (list) {
      list.scrollTo({
        top: list.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [winners]);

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

  // STOP DRAW: SELECT WINNER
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

  // SWITCH OFF: STOP WITHOUT SELECTING WINNER
  const stopShuffling = () => {
    if (!runningRef.current) return;

    clearTimeout(timerRef.current);

    runningRef.current = false;
    setRunning(false);

    setShowCelebration(false);
    setStatus("SHUFFLING STOPPED");
  };

  // SWITCH ON: START SHUFFLING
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

  // SPACEBAR: STOP DRAW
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

  // TIMER CLEANUP
  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      runningRef.current = false;
    };
  }, []);

  // RESET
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

  // EXCEL DOWNLOAD WITH PRIZE DETAILS AND BOOK NUMBER
  const downloadExcel = () => {
    if (winners.length === 0) {
      alert("No winners available!");
      return;
    }

    const data = winners.map((number, index) => ({
      "Prize Number": getPrizeRank(index),
      "Prize Name": getPrizeName(index),
      "Winning Number": number,

      // BOOK NUMBER CALCULATION
      "Book Number": `Book ${
        number <= 8750
          ? Math.ceil(number / 50)
          : 175 + Math.ceil((number - 8750) / 25)
      }`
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

  // CURRENT WINNER PRIZE DETAILS
  const currentPrizeIndex = winners.length - 1;

  const currentPrizeRank =
    showCelebration && currentPrizeIndex >= 0
      ? getPrizeRank(currentPrizeIndex)
      : "";

  const currentPrizeName =
    showCelebration && currentPrizeIndex >= 0
      ? getPrizeName(currentPrizeIndex)
      : "";

  return (
    <div className="page">
      <div className="draw-card">

        {/* HEADER */}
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

        {/* MAIN LAYOUT */}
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
              {/* PRIZE DETAILS */}
              {showCelebration && current !== null && (
                <div className="prize-result">
                  <div className="prize-rank">
                    {currentPrizeRank}
                  </div>

                  <div className="prize-name">
                    {currentPrizeName}
                  </div>
                </div>
              )}

              <div className="number-label">
                {showCelebration ? "WINNING NUMBER" : "LUCKY NUMBER"}
              </div>

              <div className="number">
                {current !== null ? current : "00000"}
              </div>

              <div className="status">
                {status}
              </div>

              {/* CELEBRATION */}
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

            <div className="winner-list" ref={winnerListRef}>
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
                    <div className="winner-meta">
                      <span>{getPrizeRank(index)}</span>
                      <small>{getPrizeName(index)}</small>
                    </div>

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