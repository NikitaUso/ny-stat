
<script setup>
import { useRoute } from 'vue-router';

const route = useRoute();
</script>

<template>
  <div class="app-container">
    <header class="navbar">
      <nav class="nav-content" aria-label="Huvudmeny">
        <router-link to="/" class="brand" aria-label="Startsida">
          <span class="brand-mark">S</span>
          <span>STATISTIK</span>
        </router-link>
        <div class="nav-links">
          <router-link to="/tentagenerator" class="nav-link" :class="{ active: route.path.startsWith('/tentagenerator') }">Tentagenerator</router-link>
          <router-link to="/quiz" class="nav-link" :class="{ active: route.path.startsWith('/quiz') }">Quiz</router-link>
          <router-link to="/flashcards" class="nav-link" :class="{ active: route.path.startsWith('/flashcards') }">Flashcards</router-link>
          <router-link to="/para-ihop" class="nav-link" :class="{ active: route.path.startsWith('/para-ihop') }">Para ihop</router-link>
          <router-link to="/fler-ovningar" class="nav-link" :class="{ active: route.path.startsWith('/fler-ovningar') }">Fler övningar</router-link>
          <router-link to="/korsord" class="nav-link" :class="{ active: route.path === '/korsord' }">Korsord</router-link>
        </div>
      </nav>
    </header>
    <main class="content-area">
      <router-view />
    </main>
  </div>
</template>

<style>
/* Nollställer allt för att garantera att sidan är vit och når kanterna */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  background: #f7f8fc !important;
  font-family: Inter, 'Segoe UI', Arial, sans-serif;
  width: 100%;
  color: #172033;
}

.app-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

/* Navbar centrerad högst upp */
.navbar {
  width: 100%;
  border-bottom: 1px solid #edf0f5;
  padding: 0.8rem 1.5rem;
  display: flex;
  justify-content: center;
  background-color: #ffffff;
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-content {
  display: flex;
  width: 100%;
  max-width: 1180px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.65rem;
  color: #172033;
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 800;
  letter-spacing: 0.14em;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: #6558d9;
  color: white;
  font-size: 1.1rem;
  letter-spacing: 0;
}

.nav-links {
  list-style: none;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
}

/* --- Huvudmenyns knappar med din färg --- */
.nav-link {
  color: #647084;
  padding: 0.65rem 0.85rem;
  font-size: 0.92rem;
  font-weight: 600;
  border-radius: 10px;
  text-decoration: none;
  transition: 0.18s ease;
}
.nav-link:hover {
  background: #f1efff;
  color: #4f46b7;
}
.nav-link.active {
  background: #eceafd;
  color: #4f46b7;
}

/* Dropdown-menyn */

/* Dropdown utan punkter */
.dropdown-content {
  display: none;
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  background-color: #ffffff;
  min-width: 150px;
  box-shadow: 0px 8px 16px rgba(0,0,0,0.1);
  border: 1px solid #e0e0e0;
  z-index: 100;
  margin-top: 5px;
  border-radius: 4px;
  list-style: none;
  padding: 0; 
}
.dropdown.open .dropdown-content {
  display: block;
  animation: dropdown-fadein 0.2s;
}
@keyframes dropdown-fadein {
  from { opacity: 0; }
  to { opacity: 1; }
}

.dropdown-content a {
  color: #333;
  padding: 12px 16px;
  text-decoration: none;
  display: block;
  font-size: 0.95rem;
  text-align: center;
}

.dropdown-content a:hover {
  background-color: #f8f9fa;
  color: rgba(37, 150, 190);
}

.content-area {
  text-align: center;
  width: 100%;
  min-height: calc(100vh - 71px);
  margin-top: 0;
  padding: 2.5rem 1.25rem;
}
</style>

<style>
@media (max-width: 600px) {
  .navbar {
    padding: 0.65rem 0.75rem;
  }
  .nav-content {
    align-items: flex-start;
    gap: 0.75rem;
  }
  .nav-links {
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .nav-link {
    font-size: 0.78rem;
    padding: 0.55rem 0.6rem;
  }
  .brand > span:last-child {
    display: none;
  }
  .content-area {
    margin-top: 0;
    padding: 1.25rem 0.75rem;
  }
}
</style>