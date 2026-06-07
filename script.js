const screens = [...document.querySelectorAll(".screen")];
const passwordPanel = document.querySelector("#passwordForm");
const keywordInput = document.querySelector("#keywordInput");
const passwordMessage = document.querySelector("#passwordMessage");
const catPop = document.querySelector("#catPop");
const progressBar = document.querySelector("#progressBar");
const loadingText = document.querySelector("#loadingText");
const drawButton = document.querySelector("#drawButton");
const fallingEgg = document.querySelector("#fallingEgg");
const collectCount = document.querySelector("#collectCount");
const celebration = document.querySelector("#celebration");
const restartButton = document.querySelector("#restartButton");
const roomScreen = document.querySelector("[data-screen='room']");
const cakeStage = document.querySelector("#cakeStage");
const birthdayCake = document.querySelector("#birthdayCake");
const micButton = document.querySelector("#micButton");
const micStatus = document.querySelector("#micStatus");
const candleButtons = [...document.querySelectorAll(".candle")];
const manualBlowButton = document.querySelector("#manualBlowButton");
const backgroundMusic = document.querySelector("#backgroundMusic");

const modals = {
  card: document.querySelector("#cardModal"),
  video: document.querySelector("#videoModal"),
  wish: document.querySelector("#wishModal"),
  final: document.querySelector("#finalModal"),
};

const videoTargets = [
  {
    video: document.querySelector("#danceVideo"),
    holder: document.querySelector("#dancePlaceholder"),
    shell: document.querySelector("#dancePlaceholder").closest(".video-frame"),
    stopAt: 40,
    bgmVolume: 0.01,
  },
  {
    video: document.querySelector("#wishVideo"),
    holder: document.querySelector("#wishPlaceholder"),
    shell: document.querySelector("#wishPlaceholder").closest(".idol-screen"),
    stopAt: 16,
    bgmVolume: 0.04,
  },
];

const loadingLines = [
  "正在布置生日房间",
  "正在给扭蛋偷偷加糖",
  "正在把小蝴蝶亮晶晶地放进卡片",
  "生日惊喜即将抵达",
];

function noteFrequency(note) {
  const [, name, octaveText] = note.match(/^([A-G]#?)(\d)$/);
  const semitones = {
    C: -9,
    "C#": -8,
    D: -7,
    "D#": -6,
    E: -5,
    F: -4,
    "F#": -3,
    G: -2,
    "G#": -1,
    A: 0,
    "A#": 1,
    B: 2,
  };
  const octave = Number(octaveText);
  return 440 * 2 ** ((semitones[name] + (octave - 4) * 12) / 12);
}

function getMusicContext() {
  if (!musicContext || musicContext.state === "closed") {
    musicContext = new AudioContext();
  }
  if (musicContext.state === "suspended") {
    musicContext.resume().catch(() => {});
  }
  return musicContext;
}

function playTone(note, start, duration, gainNode, type = "sine") {
  const context = getMusicContext();
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = noteFrequency(note);
  oscillator.connect(envelope);
  envelope.connect(gainNode);

  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(0.18, start + 0.04);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.04);
}

function startBgm() {
  if (bgmStarted && !backgroundMusic.paused) return;
  backgroundMusic.volume = 0.28;
  backgroundMusic.play().catch(() => {});
  bgmStarted = true;
}

function stopBgmNow() {
  backgroundMusic.pause();
  bgmStarted = false;
}

function fadeOutBgm() {
  setBgmVolume(0, 900);
  setTimeout(stopBgmNow, 950);
}

function setBgmVolume(target, duration = 500) {
  const start = backgroundMusic.volume;
  const startedAt = performance.now();
  const step = (now) => {
    const progress = Math.min((now - startedAt) / duration, 1);
    backgroundMusic.volume = start + (target - start) * progress;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function lowerBgmForVideo(volume) {
  if (backgroundMusic.paused) startBgm();
  setBgmVolume(volume, 450);
}

function restoreBgm() {
  if (backgroundMusic.paused) startBgm();
  setBgmVolume(0.28, 550);
}

function stopBirthdaySong() {
  birthdayTimers.forEach((timer) => clearTimeout(timer));
  birthdayTimers = [];
  if (birthdayGain && musicContext) {
    birthdayGain.gain.cancelScheduledValues(musicContext.currentTime);
    birthdayGain.gain.setValueAtTime(0.0001, musicContext.currentTime);
    birthdayGain.disconnect();
  }
  birthdayGain = null;
}

function playBirthdaySong() {
  stopBirthdaySong();
  const context = getMusicContext();
  birthdayGain = context.createGain();
  birthdayGain.gain.setValueAtTime(0.075, context.currentTime);
  birthdayGain.connect(context.destination);

  let elapsed = 0;
  birthdaySong.forEach(([note, length]) => {
    const timer = setTimeout(() => {
      const now = context.currentTime;
      if (!birthdayGain) return;
      playTone(note, now, length * 0.86, birthdayGain, "triangle");
      playTone(note.replace(/\d$/, (octave) => String(Number(octave) - 1)), now, length * 0.86, birthdayGain, "sine");
    }, elapsed * 1000);
    birthdayTimers.push(timer);
    elapsed += length;
  });

  const stopTimer = setTimeout(() => {
    if (!birthdayGain) return;
    birthdayGain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.45);
    setTimeout(() => {
      birthdayGain?.disconnect();
      birthdayGain = null;
    }, 520);
  }, elapsed * 1000 + 200);
  birthdayTimers.push(stopTimer);
}

let drawIndex = 0;
let isDrawing = false;
let loadingTimer = null;
let audioContext = null;
let micStream = null;
let micAnimation = null;
let isListening = false;
let cakeDone = false;
let musicContext = null;
let bgmTimer = null;
let bgmGain = null;
let bgmStarted = false;
let birthdayTimers = [];
let birthdayGain = null;

const bgmNotes = [
  ["G4", 0.34],
  ["B4", 0.34],
  ["D5", 0.5],
  ["E5", 0.34],
  ["D5", 0.34],
  ["B4", 0.5],
  ["A4", 0.34],
  ["C5", 0.34],
  ["E5", 0.5],
  ["D5", 0.34],
  ["C5", 0.34],
  ["A4", 0.5],
];

const birthdaySong = [
  ["G4", 0.28],
  ["G4", 0.28],
  ["A4", 0.56],
  ["G4", 0.56],
  ["C5", 0.56],
  ["B4", 1.05],
  ["G4", 0.28],
  ["G4", 0.28],
  ["A4", 0.56],
  ["G4", 0.56],
  ["D5", 0.56],
  ["C5", 1.05],
  ["G4", 0.28],
  ["G4", 0.28],
  ["G5", 0.56],
  ["E5", 0.56],
  ["C5", 0.56],
  ["B4", 0.56],
  ["A4", 1.05],
  ["F5", 0.28],
  ["F5", 0.28],
  ["E5", 0.56],
  ["C5", 0.56],
  ["D5", 0.56],
  ["C5", 1.2],
];

function showScreen(name) {
  screens.forEach((screen) => {
    screen.classList.toggle("is-active", screen.dataset.screen === name);
  });
}

function resetGate() {
  stopListening();
  stopBirthdaySong();
  stopBgmNow();
  backgroundMusic.currentTime = 0;
  passwordPanel.classList.remove("is-visible");
  catPop.classList.remove("is-visible");
  keywordInput.value = "";
  passwordMessage.textContent = "";
  showScreen("gate");
}

function resetRoomIntro() {
  stopListening();
  cakeDone = false;
  roomScreen.classList.remove("is-gacha-ready");
  cakeStage.classList.remove("is-served");
  birthdayCake.classList.remove("is-blown");
  micButton.disabled = false;
  manualBlowButton.disabled = false;
  micButton.classList.remove("is-listening");
  micStatus.textContent = "点开话筒，然后轻轻“呼”一下";
}

function beginLoading() {
  closeAllModals();
  startBgm();
  prepareVideos();
  resetRoomIntro();
  showScreen("loading");
  progressBar.style.width = "0%";
  loadingText.textContent = loadingLines[0];

  let progress = 0;
  let lineIndex = 0;
  clearInterval(loadingTimer);
  loadingTimer = setInterval(() => {
    progress += 4;
    progressBar.style.width = `${Math.min(progress, 100)}%`;

    if (progress >= (lineIndex + 1) * 25 && lineIndex < loadingLines.length - 1) {
      lineIndex += 1;
      loadingText.textContent = loadingLines[lineIndex];
    }

    if (progress >= 100) {
      clearInterval(loadingTimer);
      setTimeout(() => {
        showScreen("room");
      }, 360);
    }
  }, 80);
}

document.querySelector("[data-action='enter']").addEventListener("click", () => {
  catPop.classList.remove("is-visible");
  passwordPanel.classList.add("is-visible");
  passwordMessage.textContent = "";
  keywordInput.focus();
});

document.querySelector("[data-action='or']").addEventListener("click", beginLoading);

document.querySelector("[data-action='leave']").addEventListener("click", () => {
  passwordPanel.classList.remove("is-visible");
  catPop.classList.add("is-visible");
  setTimeout(() => catPop.classList.remove("is-visible"), 3600);
});

passwordPanel.addEventListener("submit", (event) => {
  event.preventDefault();
  if (keywordInput.value === "0607") {
    passwordMessage.textContent = "ACCESS GRANTED ♡";
    setTimeout(beginLoading, 450);
    return;
  }

  passwordMessage.textContent = "再想想，是四位生日暗号哦";
  keywordInput.select();
});

function closeAllModals() {
  Object.values(modals).forEach((modal) => {
    modal.classList.remove("is-visible");
    modal.setAttribute("aria-hidden", "true");
  });

  videoTargets.forEach(({ video }) => {
    video.pause();
  });
}

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => {
    const modal = button.closest(".modal");
    modal.classList.remove("is-visible");
    modal.setAttribute("aria-hidden", "true");
    stopBirthdaySong();
    if (modal === modals.video || modal === modals.wish) {
      videoTargets.forEach(({ video, shell }) => {
        video.pause();
        shell.classList.remove("prize-reveal");
      });
      restoreBgm();
    }
  });
});

restartButton.addEventListener("click", () => {
  drawIndex = 0;
  collectCount.textContent = "0/4";
  resetRoomIntro();
  closeAllModals();
  resetGate();
});

function stopListening() {
  if (micAnimation) {
    cancelAnimationFrame(micAnimation);
    micAnimation = null;
  }
  if (micStream) {
    micStream.getTracks().forEach((track) => track.stop());
    micStream = null;
  }
  if (audioContext && audioContext.state !== "closed") {
    audioContext.close().catch(() => {});
  }
  audioContext = null;
  isListening = false;
  micButton?.classList.remove("is-listening");
}

function completeCakeIntro() {
  if (cakeDone) return;
  cakeDone = true;
  stopListening();
  birthdayCake.classList.add("is-blown");
  micButton.disabled = true;
  manualBlowButton.disabled = true;
  micStatus.textContent = "蜡烛熄灭啦，小猫管家来收蛋糕";

  setTimeout(() => {
    cakeStage.classList.add("is-served");
  }, 1000);

  setTimeout(() => {
    roomScreen.classList.add("is-gacha-ready");
    micStatus.textContent = "扭蛋机准备好了";
  }, 4650);
}

async function startBlowDetection() {
  if (cakeDone || isListening) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    micStatus.textContent = "当前打开方式不能用话筒，请用本地服务器或 Chrome 允许麦克风";
    return;
  }

  try {
    micStatus.textContent = "正在听你的“呼”声...";
    micButton.classList.add("is-listening");
    isListening = true;

    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    audioContext = new AudioContext();
    const source = audioContext.createMediaStreamSource(micStream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);

    const samples = new Uint8Array(analyser.fftSize);
    let loudFrames = 0;

    const listen = () => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) {
        const centered = (sample - 128) / 128;
        sum += centered * centered;
      }
      const volume = Math.sqrt(sum / samples.length);
      micStatus.textContent = volume > 0.045 ? "收到风啦，再呼一下！" : "话筒已打开，靠近一点呼气";

      if (volume > 0.085) {
        loudFrames += 1;
      } else {
        loudFrames = Math.max(0, loudFrames - 1);
      }

      if (loudFrames >= 3) {
        completeCakeIntro();
        return;
      }
      micAnimation = requestAnimationFrame(listen);
    };

    listen();
  } catch {
    stopListening();
    micStatus.textContent = "没有拿到麦克风权限，允许后再点一次话筒";
  }
}

micButton.addEventListener("click", startBlowDetection);
manualBlowButton.addEventListener("click", completeCakeIntro);
candleButtons.forEach((candle) => {
  candle.addEventListener("click", completeCakeIntro);
});

async function checkVideoAsset(target) {
  const source = target.video.dataset.src;
  if (!target.video.src) {
    target.video.src = source;
    target.video.load();
  }

  if (target.video.readyState >= 3) {
    target.shell.classList.add("has-video");
    target.video.currentTime = 0;
    return true;
  }

  return new Promise((resolve) => {
    const cleanup = () => {
      target.video.removeEventListener("canplay", onReady);
      target.video.removeEventListener("error", onError);
    };
    const onReady = () => {
      cleanup();
      target.shell.classList.add("has-video");
      target.video.currentTime = 0;
      resolve(true);
    };
    const onError = () => {
      cleanup();
      target.shell.classList.remove("has-video");
      resolve(false);
    };

    target.video.addEventListener("canplay", onReady, { once: true });
    target.video.addEventListener("error", onError, { once: true });
  });
}

function prepareVideos() {
  videoTargets.forEach((target) => {
    if (!target.video.src) {
      target.video.src = target.video.dataset.src;
      target.video.load();
    }
  });
}

videoTargets.forEach((target) => {
  target.video.addEventListener("timeupdate", () => {
    if (target.video.currentTime >= target.stopAt) {
      target.video.pause();
    }
  });
});

function openModal(modal, videoTarget = null) {
  if (modal === modals.card) {
    playBirthdaySong();
  }
  if (modal === modals.video || modal === modals.wish) {
    lowerBgmForVideo(videoTarget?.bgmVolume ?? 0.04);
    stopBirthdaySong();
  }
  modal.classList.add("is-visible");
  modal.setAttribute("aria-hidden", "false");

  if (videoTarget) {
    videoTarget.shell.classList.remove("prize-reveal");
    void videoTarget.shell.offsetWidth;
    videoTarget.shell.classList.add("prize-reveal");
    setTimeout(() => videoTarget.video.play().catch(() => {}), 720);
  }
}

function dropEgg() {
  fallingEgg.classList.remove("is-dropping");
  void fallingEgg.offsetWidth;
  fallingEgg.classList.add("is-dropping");
}

function runEmojiShow() {
  celebration.innerHTML = "";
  celebration.classList.add("is-visible");
  celebration.setAttribute("aria-hidden", "false");

  const emojis = ["💗", "💖", "💕", "🎂", "🍰", "🎁", "🎀", "🦋", "✨"];
  for (let i = 0; i < 96; i += 1) {
    const item = document.createElement("span");
    item.className = "float-emoji";
    item.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    item.style.setProperty("--x", `${Math.random() * 100}%`);
    item.style.setProperty("--s", `${26 + Math.random() * 34}px`);
    item.style.setProperty("--d", `${2.6 + Math.random() * 2.2}s`);
    item.style.setProperty("--drift", `${-90 + Math.random() * 180}px`);
    item.style.setProperty("--rot", `${-180 + Math.random() * 360}deg`);
    item.style.animationDelay = `${Math.random() * 0.9}s`;
    celebration.appendChild(item);
  }

  setTimeout(() => {
    celebration.classList.remove("is-visible");
    celebration.setAttribute("aria-hidden", "true");
    openModal(modals.final);
  }, 5200);
}

async function revealPrize(index) {
  if (index === 0) {
    openModal(modals.card);
  }

  if (index === 1) {
    await checkVideoAsset(videoTargets[0]);
    openModal(modals.video, videoTargets[0]);
  }

  if (index === 2) {
    await checkVideoAsset(videoTargets[1]);
    openModal(modals.wish, videoTargets[1]);
  }

  if (index === 3) {
    runEmojiShow();
  }
}

drawButton.addEventListener("click", () => {
  if (isDrawing) return;
  isDrawing = true;
  drawButton.disabled = true;
  dropEgg();

  const currentPrize = drawIndex;
  drawIndex = Math.min(drawIndex + 1, 4);
  collectCount.textContent = `${drawIndex}/4`;

  setTimeout(async () => {
    await revealPrize(currentPrize);
    isDrawing = false;
    drawButton.disabled = false;
  }, 1000);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const visibleModal = Object.values(modals).find((modal) => modal.classList.contains("is-visible"));
  if (visibleModal && visibleModal !== modals.final) {
    visibleModal.classList.remove("is-visible");
    visibleModal.setAttribute("aria-hidden", "true");
    stopBirthdaySong();
    videoTargets.forEach(({ video, shell }) => {
      video.pause();
      shell.classList.remove("prize-reveal");
    });
    if (visibleModal === modals.video || visibleModal === modals.wish) restoreBgm();
  }
});
