<template>
  <section class="page-shell">
    <header class="page-heading">
      <p class="eyebrow">Övning</p>
      <h1>Korsord</h1>
      <p>Lös ledtrådarna och fyll i begreppen, en bokstav i taget.</p>
    </header>

    <section class="wordbank-card" aria-label="Korsordets ordlista">
      <div class="wordbank-copy">
        <p class="eyebrow">Hela ordlistan</p>
        <h2>Alla begrepp är med</h2>
        <p>
          Korsordet hämtar ord från både föreläsningarna och boken.
          Varje omgång får ett nytt slumpat urval.
        </p>
        <div class="source-tags">
          <span>Föreläsningar</span>
          <span>Boken</span>
        </div>
      </div>
      <div class="wordbank-actions">
        <span class="term-count">{{ crosswordTerms.length }} begrepp</span>
        <div class="action-group">
          <button @click="generateCrossword" class="primary-btn">Skapa nytt korsord <span aria-hidden="true">↻</span></button>
          <button @click="checkAnswers" class="secondary-btn" :disabled="!grid">Autorätta</button>
          <button @click="revealAll" class="secondary-btn" :disabled="!grid">Visa facit</button>
        </div>
      </div>
    </section>

    <div v-if="grid" class="crossword-layout">
      <section class="grid-panel">
        <header class="panel-heading">
          <div>
            <p class="eyebrow">Ditt korsord</p>
            <h2>Fyll i rutorna</h2>
          </div>
          <span class="keyboard-hint">En ruta = en bokstav</span>
        </header>

        <div class="grid-wrapper">
          <div class="grid-container">
            <div v-for="(row, r) in grid" :key="r" class="grid-row">
              <div
                v-for="(cell, c) in row"
                :key="c"
                class="cell"
                :class="{
                  'cell-block': !cell.char,
                  'cell-active': cell.char,
                  'cell-correct': cell.isCorrect,
                  'cell-incorrect': cell.isIncorrect,
                  'cell-focused': focusedCell?.r === r && focusedCell?.c === c
                }"
                @click="cellClicked(r, c)"
                @contextmenu="(e) => handleRightClick(e, r, c)"
              >
                <span v-if="cell.number" class="cell-number">{{ cell.number }}</span>
                <input
                  v-if="cell.char"
                  :id="`cell-${r}-${c}`"
                  v-model="cell.input"
                  type="text"
                  maxlength="1"
                  autocomplete="off"
                  :disabled="revealed"
                  @input="(e) => handleInput(e, r, c)"
                  @keydown="(e) => handleKeydown(e, r, c)"
                  @focus="cellClicked(r, c)"
                />
              </div>
            </div>
          </div>
        </div>

        <p class="grid-tip">Tips: högerklicka på en ruta om du vill visa en bokstav.</p>
      </section>

      <aside class="clues-panel">
        <header class="panel-heading clues-heading">
          <div>
            <p class="eyebrow">Ledtrådar</p>
            <h2>Vågrätt och lodrätt</h2>
          </div>
          <span class="clue-count">{{ clues.across.length + clues.down.length }} ord</span>
        </header>

        <div class="clues-container">
          <div class="clues-column">
            <h3 :class="{ 'active-clue-header': activeDirection === 'across' }">
              Vågrätt <span>{{ clues.across.length }}</span>
            </h3>
            <ul>
              <li v-for="clue in clues.across" :key="clue.number" :class="{ 'highlight-clue': isClueActive(clue.number, 'across') }">
                <strong>{{ clue.number }}</strong><span>{{ clue.text }}</span>
              </li>
              <li v-if="clues.across.length === 0" class="empty-msg">Inga vågräta ord.</li>
            </ul>
          </div>
          <div class="clues-column">
            <h3 :class="{ 'active-clue-header': activeDirection === 'down' }">
              Lodrätt <span>{{ clues.down.length }}</span>
            </h3>
            <ul>
              <li v-for="clue in clues.down" :key="clue.number" :class="{ 'highlight-clue': isClueActive(clue.number, 'down') }">
                <strong>{{ clue.number }}</strong><span>{{ clue.text }}</span>
              </li>
              <li v-if="clues.down.length === 0" class="empty-msg">Inga lodräta ord.</li>
            </ul>
          </div>
        </div>
      </aside>

      <div
        v-if="contextMenu.visible"
        class="context-menu"
        :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
        @click="showLetter"
      >
        Visa bokstav
      </div>
    </div>

    <div v-else class="empty-card">
      <div class="empty-icon">Aa</div>
      <h2>Inga ord passar i det här urvalet</h2>
      <p>Välj ett annat område eller en annan underkategori och försök igen.</p>
    </div>
  </section>
</template>

<script setup>
import { ref, reactive, onMounted, nextTick } from 'vue';
import { getStudyClue, studyTerms } from '../data/studyData.js';

const GRID_SIZE = 48;
const crosswordTerms = studyTerms.filter(item => item.tools.includes('crossword'));
const grid = ref([]);
const clues = reactive({ across: [], down: [] });
const revealed = ref(false);
const hasChecked = ref(false);
const activeDirection = ref('across'); // 'across' eller 'down'
const focusedCell = ref(null); // {r, c}
const isAutoMoving = ref(false); // För att förhindra riktningsändring vid automatisk förflyttning
const contextMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  r: null,
  c: null
});

const normalize = (str) => {
  return str.replace(/[^a-zA-ZåäöÅÄÖ]/g, '').toUpperCase();
};

const createEmptyGrid = () => {
  const g = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      row.push({ 
        char: null, 
        input: '', 
        number: null, 
        isCorrect: false,
        isIncorrect: false,
        isAcross: false,
        isDown: false 
      });
    }
    g.push(row);
  }
  return g;
};

const placeWords = (words) => {
  let bestGrid = null;
  let bestScore = -1;
  
  for (let attempt = 0; attempt < 50; attempt++) {
    const tempGrid = createEmptyGrid();
    const placedWords = [];
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    const candidates = shuffled.slice(0, 25);

    const firstWord = candidates[0];
    const startR = Math.floor(GRID_SIZE / 2);
    const startC = Math.floor((GRID_SIZE - firstWord.word.length) / 2);
    
    if (canPlace(tempGrid, firstWord.word, startR, startC, 'across')) {
      placeOnGrid(tempGrid, firstWord, startR, startC, 'across');
      placedWords.push({ ...firstWord, r: startR, c: startC, dir: 'across' });
    }

    for (let i = 1; i < candidates.length; i++) {
      const current = candidates[i];
      let placed = false;

      for (const p of placedWords) {
        if (placed) break;
        for (let j = 0; j < p.word.length; j++) {
          for (let k = 0; k < current.word.length; k++) {
            if (p.word[j] === current.word[k]) {
              const dir = p.dir === 'across' ? 'down' : 'across';
              const r = p.dir === 'across' ? p.r - k : p.r + j;
              const c = p.dir === 'across' ? p.c + j : p.c - k;

              if (canPlace(tempGrid, current.word, r, c, dir)) {
                placeOnGrid(tempGrid, current, r, c, dir);
                placedWords.push({ ...current, r, c, dir });
                placed = true;
                break;
              }
            }
          }
          if (placed) break;
        }
      }
      
      if (placedWords.length >= 8) break;
    }

    const across = placedWords.filter(w => w.dir === 'across').length;
    const down = placedWords.filter(w => w.dir === 'down').length;
    
    let score = placedWords.length;
    if (across < 3 || down < 3) score -= 5;
    const balance = 1 - Math.abs(across - down) / (across + down + 1);
    score += balance * 2;

    if (score > bestScore) {
      const minR = Math.min(...placedWords.map(word => word.r));
      const minC = Math.min(...placedWords.map(word => word.c));
      const maxR = Math.max(...placedWords.map(word => word.r + (word.dir === 'down' ? word.word.length - 1 : 0)));
      const maxC = Math.max(...placedWords.map(word => word.c + (word.dir === 'across' ? word.word.length - 1 : 0)));

      bestScore = score;
      bestGrid = {
        grid: tempGrid.slice(minR, maxR + 1).map(row => row.slice(minC, maxC + 1)),
        placed: placedWords.map(word => ({ ...word, r: word.r - minR, c: word.c - minC })),
      };
    }
  }
  return bestGrid;
};

const canPlace = (g, word, r, c, dir) => {
  if (r < 0 || c < 0) return false;
  if (dir === 'across') {
    if (c + word.length > GRID_SIZE) return false;
    if (c > 0 && g[r][c-1].char) return false; 
    if (c + word.length < GRID_SIZE && g[r][c+word.length].char) return false; 
  } else {
    if (r + word.length > GRID_SIZE) return false;
    if (r > 0 && g[r-1][c].char) return false; 
    if (r + word.length < GRID_SIZE && g[r+word.length][c].char) return false; 
  }

  for (let i = 0; i < word.length; i++) {
    const rr = dir === 'across' ? r : r + i;
    const cc = dir === 'across' ? c + i : c;
    if (g[rr][cc].char && g[rr][cc].char !== word[i]) return false;
    if (!g[rr][cc].char) {
      if (dir === 'across') {
        if (rr > 0 && g[rr-1][cc].char) return false;
        if (rr < GRID_SIZE-1 && g[rr+1][cc].char) return false;
      } else {
        if (cc > 0 && g[rr][cc-1].char) return false;
        if (cc < GRID_SIZE-1 && g[rr][cc+1].char) return false;
      }
    }
  }
  return true;
};

const placeOnGrid = (g, wordObj, r, c, dir) => {
  for (let i = 0; i < wordObj.word.length; i++) {
    const rr = dir === 'across' ? r : r + i;
    const cc = dir === 'across' ? c + i : c;
    g[rr][cc].char = wordObj.word[i];
    if (dir === 'across') g[rr][cc].isAcross = true;
    if (dir === 'down') g[rr][cc].isDown = true;
  }
};

const generateCrossword = () => {
  revealed.value = false;
  hasChecked.value = false;
  focusedCell.value = null;
  activeDirection.value = 'across';
  
  const wordList = crosswordTerms
    .map(item => ({ word: normalize(item.term), clue: getStudyClue(item) }))
    .filter(w => w.word.length > 2 && w.word.length <= GRID_SIZE);

  if (wordList.length === 0) {
    grid.value = null;
    clues.across = [];
    clues.down = [];
    return;
  }

  const result = placeWords(wordList);
  
  if (result) {
    grid.value = result.grid;
    clues.across = [];
    clues.down = [];
    let counter = 1;

    result.placed.sort((a, b) => (a.r - b.r) || (a.c - b.c));

    result.placed.forEach(p => {
      let num = grid.value[p.r][p.c].number;
      if (!num) {
        num = counter++;
        grid.value[p.r][p.c].number = num;
      }
      if (p.dir === 'across') clues.across.push({ number: num, text: p.clue });
      else clues.down.push({ number: num, text: p.clue });
    });
  }
};

const revealAll = () => {
  revealed.value = true;
  grid.value.forEach(row => {
    row.forEach(cell => {
      if (cell.char) {
        cell.input = cell.char;
        cell.isCorrect = true;
        cell.isIncorrect = false;
      }
    });
  });
};

const checkAnswers = () => {
  hasChecked.value = true;
  grid.value.forEach(row => {
    row.forEach(cell => {
      if (cell.char) {
        const hasAnswer = Boolean(cell.input);
        cell.isCorrect = hasAnswer && cell.input.toUpperCase() === cell.char;
        cell.isIncorrect = hasAnswer && !cell.isCorrect;
      }
    });
  });
};

// --- UPPDATERAD LOGIK FÖR SKRIVANDE OCH BACKSPACE ---

const cellClicked = (r, c) => {
  const cell = grid.value[r][c];
  if (!cell.char) return;

  // Om vi flyttar automatiskt, ändra inte riktning
  if (isAutoMoving.value) {
    isAutoMoving.value = false;
    return;
  }

  if (focusedCell.value?.r === r && focusedCell.value?.c === c) {
    if (cell.isAcross && cell.isDown) {
      activeDirection.value = activeDirection.value === 'across' ? 'down' : 'across';
    }
  } else {
    focusedCell.value = { r, c };
    if (cell.isAcross && !cell.isDown) activeDirection.value = 'across';
    else if (!cell.isAcross && cell.isDown) activeDirection.value = 'down';
  }
};

// Hantera vanlig inmatning (framåt)
const handleInput = (e, r, c) => {
  const val = e.target.value.toUpperCase();
  // Uppdatera modellen manuellt för säkerhets skull
  grid.value[r][c].input = val.slice(-1); // Ta bara sista tecknet om man skriver snabbt

  const cell = grid.value[r][c];
  if (cell.char) {
    if (!cell.input) {
      cell.isCorrect = false;
      cell.isIncorrect = false;
    } else if (hasChecked.value || cell.isCorrect || cell.isIncorrect) {
      cell.isCorrect = cell.input.toUpperCase() === cell.char;
      cell.isIncorrect = !cell.isCorrect;
    }
  }

  if (val) {
    moveFocus(r, c, 1); // Flytta 1 steg framåt
  }
};

// Hantera Backspace (bakåt)
const handleKeydown = (e, r, c) => {
  if (e.key === 'Backspace') {
    // Om rutan redan är tom, hoppa bakåt först och töm sedan den rutan
    if (!grid.value[r][c].input) {
      e.preventDefault(); // Förhindra standardbeteende
      moveFocus(r, c, -1);
    }
    // Om rutan har en bokstav kommer v-model tömma den automatiskt, vi stannar kvar
  }
};

const moveFocus = (r, c, step) => {
  let nextR = r;
  let nextC = c;

  if (activeDirection.value === 'across') {
    nextC += step;
  } else {
    nextR += step;
  }

  // Kolla att vi är inom gränserna
  if (nextR >= 0 && nextR < GRID_SIZE && nextC >= 0 && nextC < GRID_SIZE) {
    const nextCell = grid.value[nextR][nextC];
    
    // Om nästa ruta är en del av korsordet, flytta fokus
    if (nextCell.char) {
      focusedCell.value = { r: nextR, c: nextC };
      // BEHÅLL activeDirection - ändra INTE riktningen automatiskt
      
      // Om vi backar (step -1) och rutan vi landar på har text, töm den
      if (step === -1 && nextCell.input) {
        grid.value[nextR][nextC].input = '';
        grid.value[nextR][nextC].isCorrect = false;
        grid.value[nextR][nextC].isIncorrect = false;
      }

      // Markera att vi flyttar automatiskt så cellClicked inte ändrar riktning
      isAutoMoving.value = true;

      // Sätt fokus i DOM
      nextTick(() => {
        const el = document.getElementById(`cell-${nextR}-${nextC}`);
        if (el) el.focus();
      });
    }
  }
};

const isClueActive = (num, dir) => {
  if (!focusedCell.value) return false;
  return activeDirection.value === dir;
};

const handleRightClick = (e, r, c) => {
  e.preventDefault();
  const cell = grid.value[r][c];
  if (!cell.char) return; // Visa bara meny för aktiva celler
  
  contextMenu.visible = true;
  contextMenu.x = e.clientX;
  contextMenu.y = e.clientY;
  contextMenu.r = r;
  contextMenu.c = c;
};

const showLetter = () => {
  if (contextMenu.r !== null && contextMenu.c !== null) {
    const cell = grid.value[contextMenu.r][contextMenu.c];
    if (cell.char) {
      cell.input = cell.char;
      cell.isCorrect = true;
      cell.isIncorrect = false;
    }
  }
  contextMenu.visible = false;
};

const hideContextMenu = () => {
  contextMenu.visible = false;
};

onMounted(() => {
  generateCrossword();
  // Stäng context menu när man klickar någon annanstans
  document.addEventListener('click', hideContextMenu);
});
</script>

<style scoped>
.page-shell {
  width: min(1180px, 100%);
  margin: 0 auto;
  color: #172033;
  text-align: left;
}

.page-heading {
  margin: 0 0 1.8rem;
}

.eyebrow {
  margin: 0 0 .45rem;
  color: #6558d9;
  font-size: .74rem;
  font-weight: 800;
  letter-spacing: .14em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  color: #172033;
  font-size: clamp(2.15rem, 5vw, 3.25rem);
  font-weight: 750;
  letter-spacing: -.055em;
  line-height: 1.08;
}

.page-heading > p:last-child {
  margin: .7rem 0 0;
  color: #758096;
  font-size: 1rem;
}

.wordbank-card,
.grid-panel,
.clues-panel,
.empty-card {
  border: 1px solid #e7eaf2;
  border-radius: 22px;
  background: #fff;
  box-shadow: 0 16px 42px rgba(32, 39, 67, .065);
}

.wordbank-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2rem;
  padding: 1.35rem;
  margin-bottom: 1.1rem;
}

.panel-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.panel-heading .eyebrow {
  margin-bottom: .25rem;
  font-size: .67rem;
}

.panel-heading h2 {
  margin: 0;
  color: #222b40;
  font-size: 1.05rem;
  font-weight: 750;
}

.wordbank-copy {
  max-width: 610px;
}

.wordbank-copy h2 {
  margin: 0;
  color: #222b40;
  font-size: 1.2rem;
  font-weight: 750;
  letter-spacing: -.025em;
}

.wordbank-copy > p:not(.eyebrow) {
  margin: .4rem 0 0;
  color: #758096;
  font-size: .86rem;
  line-height: 1.55;
}

.source-tags {
  display: flex;
  flex-wrap: wrap;
  gap: .45rem;
  margin-top: .75rem;
}

.source-tags span {
  padding: .3rem .6rem;
  border: 1px solid #e8e7fb;
  border-radius: 999px;
  background: #f8f7ff;
  color: #6558b8;
  font-size: .68rem;
  font-weight: 700;
}

.wordbank-actions {
  display: grid;
  justify-items: end;
  gap: .7rem;
}

.term-count,
.clue-count {
  padding: .45rem .7rem;
  border: 1px solid #e8e7fb;
  border-radius: 999px;
  background: #f6f5ff;
  color: #6258bd;
  font-size: .78rem;
  font-weight: 700;
  white-space: nowrap;
}

.action-group {
  display: flex;
  gap: .55rem;
}

.primary-btn,
.secondary-btn {
  display: inline-flex;
  min-height: 46px;
  align-items: center;
  justify-content: center;
  gap: .5rem;
  padding: 0 1rem;
  border: 0;
  border-radius: 11px;
  font: inherit;
  font-size: .83rem;
  font-weight: 750;
  cursor: pointer;
  white-space: nowrap;
  transition: transform .16s ease, background .16s ease, box-shadow .16s ease;
}

.primary-btn {
  background: #6558d9;
  box-shadow: 0 6px 14px rgba(101, 88, 217, .2);
  color: #fff;
}

.primary-btn:hover {
  transform: translateY(-1px);
  background: #5348c3;
  box-shadow: 0 8px 18px rgba(101, 88, 217, .25);
}

.secondary-btn {
  border: 1px solid #e1e4ed;
  background: #fff;
  color: #465168;
}

.secondary-btn:hover:not(:disabled) {
  transform: translateY(-1px);
  border-color: #b7b1ee;
  color: #5145c0;
}

.secondary-btn:disabled {
  opacity: .45;
  cursor: not-allowed;
}

.crossword-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(340px, .85fr);
  align-items: start;
  gap: 1rem;
}

.grid-panel,
.clues-panel {
  min-width: 0;
  padding: 1.35rem;
}

.panel-heading {
  margin-bottom: 1.15rem;
}

.keyboard-hint {
  color: #8a93a5;
  font-size: .75rem;
  text-align: right;
}

.grid-wrapper {
  max-width: 100%;
  overflow: auto;
  padding: .75rem;
  border: 1px solid #eceef4;
  border-radius: 16px;
  background: #f7f8fc;
}

.grid-container {
  display: flex;
  width: max-content;
  flex-direction: column;
  gap: 2px;
  margin: 0 auto;
}

.grid-row {
  display: flex;
  gap: 2px;
}

.cell {
  position: relative;
  display: flex;
  width: clamp(16px, 1.7vw, 22px);
  height: clamp(16px, 1.7vw, 22px);
  align-items: center;
  justify-content: center;
}

.cell-active {
  border: 1px solid #d7dbe6;
  border-radius: 5px;
  background: #fff;
  box-shadow: 0 1px 2px rgba(32, 39, 67, .04);
}

.cell-correct {
  border-color: #95cba8;
  background: #edf8f0;
}

.cell-incorrect {
  border-color: #dfa2a2;
  background: #fff1f1;
}

.cell-focused {
  z-index: 1;
  border-color: #7669e5;
  outline: 2px solid rgba(101, 88, 217, .58);
  box-shadow: 0 0 0 2px rgba(101, 88, 217, .2);
}

.cell-block {
  border: none;
  background: transparent;
}

.cell input {
  width: 100%;
  height: 100%;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: #242d42;
  font-size: clamp(11px, 1.2vw, 15px);
  font-weight: 750;
  text-align: center;
  text-transform: uppercase;
  cursor: text;
}

.cell-number {
  position: absolute;
  z-index: 2;
  top: 1px;
  left: 3px;
  color: #747d90;
  font-size: 8px;
  font-weight: 700;
  line-height: 1;
  pointer-events: none;
}

.grid-tip {
  margin: .85rem .15rem 0;
  color: #8a93a5;
  font-size: .75rem;
}

.clues-container {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

.clues-column {
  min-width: 0;
}

.clues-column h3 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: .5rem;
  padding: 0 0 .65rem;
  border-bottom: 1px solid #eceef4;
  color: #525d73;
  font-size: .78rem;
  font-weight: 800;
}

.clues-column h3 span {
  display: grid;
  min-width: 22px;
  height: 22px;
  place-items: center;
  border-radius: 7px;
  background: #f1f0ff;
  color: #6558d9;
  font-size: .68rem;
}

.active-clue-header {
  color: #5145b8 !important;
}

.clues-column ul {
  display: grid;
  gap: .35rem;
  margin: .65rem 0 0;
  padding: 0;
  list-style: none;
}

.clues-column li {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  gap: .45rem;
  padding: .55rem .5rem;
  border: 1px solid transparent;
  border-radius: 9px;
  color: #69748a;
  font-size: .75rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.clues-column li strong {
  display: grid;
  width: 22px;
  height: 22px;
  place-items: center;
  border-radius: 7px;
  background: #f2f3f7;
  color: #4b566c;
  font-size: .68rem;
}

.clues-column li.highlight-clue {
  border-color: #e8e6fb;
  background: #f8f7ff;
  color: #4c5570;
}

.clues-column li.highlight-clue strong {
  background: #e9e7ff;
  color: #5145b8;
}

.clues-column li.empty-msg {
  display: block;
  color: #9299a8;
  font-style: italic;
}

.context-menu {
  position: fixed;
  z-index: 1000;
  padding: .65rem .9rem;
  border: 1px solid #e2e0fa;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 12px 30px rgba(32, 39, 67, .15);
  color: #5145b8;
  font-size: .78rem;
  font-weight: 750;
  cursor: pointer;
  user-select: none;
}

.context-menu:hover {
  background: #f5f4ff;
}

.empty-card {
  display: grid;
  min-height: 300px;
  align-content: center;
  justify-items: center;
  padding: 2rem;
  text-align: center;
}

.empty-icon {
  display: grid;
  width: 64px;
  height: 64px;
  place-items: center;
  border-radius: 20px;
  background: #f0efff;
  color: #6558d9;
  font-size: 1.45rem;
  font-weight: 800;
}

.empty-card h2 {
  margin: 1rem 0 .25rem;
  color: #222b40;
  font-size: 1.2rem;
  font-weight: 750;
}

.empty-card p {
  margin: 0;
  color: #8791a3;
  font-size: .9rem;
}

@media (max-width: 1050px) {
  .crossword-layout { grid-template-columns: minmax(0, 1fr); }
}

@media (max-width: 720px) {
  .wordbank-card {
    align-items: stretch;
    flex-direction: column;
    gap: 1.25rem;
  }

  .wordbank-actions {
    justify-items: stretch;
  }

  .wordbank-actions .term-count {
    justify-self: start;
  }

  .action-group {
    flex-wrap: wrap;
  }

  .action-group .primary-btn {
    flex: 1 1 100%;
  }

  .action-group .secondary-btn {
    flex: 1;
  }

  .grid-panel,
  .clues-panel,
  .wordbank-card {
    padding: 1rem;
  }
}

@media (max-width: 520px) {
  .clues-container {
    grid-template-columns: minmax(0, 1fr);
  }

  .panel-heading {
    align-items: flex-start;
  }

  .keyboard-hint {
    max-width: 120px;
  }
}
</style>