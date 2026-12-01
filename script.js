document.addEventListener("DOMContentLoaded", function () {
  const cake = document.querySelector(".cake");
  const candleCountDisplay = document.getElementById("candleCount");
  const enableShakeButton = document.getElementById("enableShake");
  const shakeStatus = document.getElementById("shakeStatus");
  let candles = [];
  let audioContext;
  let analyser;
  let microphone;

  function updateCandleCount() {
    const activeCandles = candles.filter(
      (candle) => !candle.classList.contains("out")
    ).length;
    candleCountDisplay.textContent = activeCandles;
  }

  function addCandle(left, top) {
    const candle = document.createElement("div");
    candle.className = "candle";
    candle.style.left = left + "px";
    candle.style.top = top + "px";

    const flame = document.createElement("div");
    flame.className = "flame";
    candle.appendChild(flame);

    cake.appendChild(candle);
    candles.push(candle);
    updateCandleCount();
  }

  // Start with candles already placed on the cake. Candles cannot be added by tapping.
  const candleTotal = 10;
  for (let i = 0; i < candleTotal; i++) {
    // Leave the front center open so the candles don't cover the message.
    if ((i >= 4 && i <= 6) || i === 7) continue;
    const angle = (2 * Math.PI * i) / candleTotal - Math.PI / 2;
    // Place the base of each candle along the elliptical edge of the icing.
    addCandle(127 + 101 * Math.cos(angle), 46 + 35 * Math.sin(angle) - 35);
  }

  function isBlowing() {
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(dataArray);

    let sum = 0;
    for (let i = 0; i < bufferLength; i++) {
      sum += dataArray[i];
    }
    let average = sum / bufferLength;

    return average > 40; //
  }

  function blowOutCandles() {
    let blownOut = 0;

    if (isBlowing()) {
      candles.forEach((candle) => {
        if (!candle.classList.contains("out") && Math.random() > 0.5) {
          candle.classList.add("out");
          blownOut++;
        }
      });
    }

    if (blownOut > 0) {
      updateCandleCount();
    }
  }

  let previousAcceleration;
  let firstShakeTime = 0;
  let lastExtinguishTime = 0;

  function handleMotion(event) {
    const acceleration = event.accelerationIncludingGravity || event.acceleration;
    if (!acceleration || [acceleration.x, acceleration.y, acceleration.z].some((axis) => axis == null)) return;

    const current = { x: acceleration.x, y: acceleration.y, z: acceleration.z };
    if (previousAcceleration) {
      const change = Math.hypot(
        current.x - previousAcceleration.x,
        current.y - previousAcceleration.y,
        current.z - previousAcceleration.z
      );
      const now = Date.now();
      if (change > 12 && now - lastExtinguishTime > 1000) {
        if (now - firstShakeTime >= 100 && now - firstShakeTime <= 800) {
          candles.forEach((candle) => candle.classList.add("out"));
          updateCandleCount();
          shakeStatus.textContent = "เทียนดับแล้ว!";
          lastExtinguishTime = now;
          firstShakeTime = 0;
        } else {
          firstShakeTime = now;
        }
      }
    }
    previousAcceleration = current;
  }

  enableShakeButton.addEventListener("click", async function () {
    if (!window.DeviceMotionEvent) {
      shakeStatus.textContent = "อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับการเขย่า";
      return;
    }

    try {
      if (typeof DeviceMotionEvent.requestPermission === "function") {
        const permission = await DeviceMotionEvent.requestPermission();
        if (permission !== "granted") {
          shakeStatus.textContent = "ต้องอนุญาตเซนเซอร์การเคลื่อนไหวก่อน";
          return;
        }
      }
      window.addEventListener("devicemotion", handleMotion);
      enableShakeButton.disabled = true;
      shakeStatus.textContent = "พร้อมแล้ว เขย่ามือถือเพื่อดับเทียน";
    } catch (error) {
      shakeStatus.textContent = "เปิดเซนเซอร์ไม่ได้ กรุณาใช้หน้าเว็บผ่าน HTTPS และลองอีกครั้ง";
    }
  });

  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then(function (stream) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioContext.createAnalyser();
        microphone = audioContext.createMediaStreamSource(stream);
        microphone.connect(analyser);
        analyser.fftSize = 256;
        setInterval(blowOutCandles, 200);
      })
      .catch(function (err) {
        console.log("Unable to access microphone: " + err);
      });
  } else {
    console.log("getUserMedia not supported on your browser!");
  }
});
