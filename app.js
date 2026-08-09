const cases = [
  { id:'001', title:'The Missing Morning', image:'assets/missing-morning.png', difficulty:'★★☆', description:'The morning started without a ring. Follow the muddy paw prints and recover the Golden Alarm Clock before first bell.', clue:'The window was open—but the muddy prints point into the room.' },
  { id:'002', title:'The Lost Vlogger', image:'assets/lost-vlogger.png', difficulty:'★★★', description:'Mia’s last video ends on a mysterious shadow. Search her studio and discover who—or what—stepped behind the lens.', clue:'There is one reflection in the footage that should not be there.' },
  { id:'003', title:'Escape from Monday', image:'assets/escape-monday.png', difficulty:'★★★', description:'Monday is repeating itself. Crack the calendar code and find the exit before the bell rings again.', clue:'Every crossed-out date shares the same tiny paw-print mark.' }
];

const dialog = document.querySelector('#case-dialog');
const solved = new Set(JSON.parse(localStorage.getItem('jda-solved') || '[]'));
let activeCase;

function openCase(id) {
  activeCase = cases.find(item => item.id === id);
  document.querySelector('#dialog-image').src = activeCase.image;
  document.querySelector('#dialog-image').alt = `${activeCase.title} case artwork`;
  document.querySelector('#dialog-label').textContent = `Case #${activeCase.id} · ${activeCase.difficulty}`;
  document.querySelector('#dialog-title').textContent = activeCase.title;
  document.querySelector('#dialog-description').textContent = activeCase.description;
  document.querySelector('#dialog-clue').textContent = activeCase.clue;
  document.querySelector('#begin-case span').textContent = solved.has(id) ? 'Reopen investigation' : 'Begin investigation';
  dialog.showModal();
}

document.querySelectorAll('[data-case]').forEach(button => {
  button.addEventListener('click', () => button.dataset.case === '001' ? window.startCaseOne() : button.dataset.case === '002' ? window.startCaseTwo() : button.dataset.case === '003' ? window.startCaseThree() : openCase(button.dataset.case));
});
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
document.querySelector('#begin-case').addEventListener('click', () => {
  solved.add(activeCase.id);
  localStorage.setItem('jda-solved', JSON.stringify([...solved]));
  dialog.close();
  showToast(`Case #${activeCase.id} opened · evidence board ready`);
});

function showToast(message) {
  const toast = document.querySelector('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2400);
}

let audioContext, masterGain, musicTimer, audioOn = false;
const beat = 60 / 82;

function playTone(frequency, start, length, volume, type = 'triangle') {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  filter.type = 'lowpass';
  filter.frequency.value = type === 'sine' ? 420 : 1400;
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + .02);
  gain.gain.exponentialRampToValueAtTime(.0001, start + length);
  oscillator.connect(filter).connect(gain).connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + length + .03);
}

function scheduleBar(start, index) {
  const chords = [[146.83,174.61,220,246.94],[116.54,146.83,174.61,220],[98,116.54,146.83,164.81],[110,138.59,164.81,196]];
  const bass = [73.42,58.27,49,55];
  const melody = [[293.66,349.23,329.63],[261.63,293.66,220],[233.08,293.66,261.63],[220,277.18,329.63]][index % 4];
  chords[index % 4].forEach((note, i) => playTone(note, start + i * .02, beat * 3.6, .012));
  playTone(bass[index % 4], start, beat * .7, .055, 'sine');
  playTone(bass[index % 4] * 1.5, start + beat * 2, beat * .5, .03, 'sine');
  melody.forEach((note, i) => playTone(note, start + beat * (i + .65), beat * .5, .02));
}

function startMusic() {
  audioContext ||= new AudioContext();
  if (!masterGain) {
    masterGain = audioContext.createGain();
    masterGain.connect(audioContext.destination);
  }
  masterGain.gain.cancelScheduledValues(audioContext.currentTime);
  masterGain.gain.value = .65;
  audioContext.resume();
  let bar = 0;
  let next = audioContext.currentTime + .08;
  const queue = () => {
    while (next < audioContext.currentTime + 1.2) {
      scheduleBar(next, bar++);
      next += beat * 4;
    }
  };
  queue();
  musicTimer = setInterval(queue, 450);
}

function stopMusic() {
  clearInterval(musicTimer);
  const now = audioContext.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.setValueAtTime(masterGain.gain.value, now);
  masterGain.gain.linearRampToValueAtTime(.0001, now + .35);
  setTimeout(() => { if (!audioOn) audioContext.suspend(); }, 400);
}

document.querySelector('#sound-toggle').addEventListener('click', function () {
  audioOn = !audioOn;
  audioOn ? startMusic() : stopMusic();
  this.classList.toggle('playing', audioOn);
  this.setAttribute('aria-pressed', String(audioOn));
  this.setAttribute('aria-label', audioOn ? 'Turn detective music off' : 'Turn detective music on');
});
document.querySelector('#settings-button').addEventListener('click', () => showToast('Academy settings are locked during training'));
