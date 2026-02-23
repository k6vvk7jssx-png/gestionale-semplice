// --- 1. CONFIGURAZIONE CLERK (LOGIN) ---
// ATTENZIONE: Sostituisci la stringa qui sotto con la tua VERA chiave di Clerk (inizia con pk_)
const clerkPubKey = 'pk_test_aG9seS1mbG91bmRlci0zNi5jbGVyay5hY2NvdW50cy5kZXYk';

// Funzione principale che avvia l'app
async function initApp() {
    // Carichiamo lo script di Clerk
    const script = document.createElement('script');
    script.src = `https://cdn.jsdelivr.net/npm/@clerk/clerk-js@4/dist/clerk.browser.js`;
    script.crossOrigin = "anonymous";
    
    script.onload = async () => {
        const Clerk = window.Clerk;
        await Clerk.load({ publishableKey: clerkPubKey });

        if (Clerk.user) {
            // L'utente ha fatto l'accesso: mostriamo la dashboard
            document.getElementById('login-section').style.display = 'none';
            document.getElementById('dashboard-section').style.display = 'block';
            inizializzaGrafici();
        } else {
            // L'utente non ha fatto l'accesso: mostriamo il login
            document.getElementById('login-section').style.display = 'block';
            document.getElementById('dashboard-section').style.display = 'none';
            const buttonDiv = document.getElementById('clerk-button-container');
            Clerk.mountSignIn(buttonDiv);
        }
    };
    document.body.appendChild(script);
}

// --- 2. LOGICA GRAFICI (CHART.JS) E EMOTICON ---
function inizializzaGrafici() {
    // Dati temporanei di prova (Li sostituiremo con Python e Supabase nel Passo 4)
    const entrateNetteMensili = 2000;
    const usciteMensili = 600; 

    const entrateNetteAnnuali = 24000;
    const usciteAnnuali = 8000;

    // Logica Emoticon: Se uscite > 40% delle entrate = triste, altrimenti = felice
    const emoticonEl = document.getElementById('emoticon-status');
    const soglia = entrateNetteMensili * 0.40;
    
    if (usciteMensili > soglia) {
        emoticonEl.textContent = '😢';
    } else {
        emoticonEl.textContent = '😀';
    }

    // Colori moderni (Rosso per le uscite, Verde per i soldi rimasti)
    const coloriGrafico = ['#ff3b30', '#34c759']; 

    // Disegna Grafico Mensile (Centrale)
    const ctxMensile = document.getElementById('graficoMensile').getContext('2d');
    new Chart(ctxMensile, {
        type: 'doughnut',
        data: {
            labels: ['Uscite', 'Rimanenza'],
            datasets: [{
                data: [usciteMensili, entrateNetteMensili - usciteMensili],
                backgroundColor: coloriGrafico,
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '75%', // Lascia un grande buco al centro per l'emoticon
            plugins: { legend: { display: false } } // Niente scritte per un look pulito
        }
    });

    // Disegna Grafico Annuale (In alto a destra)
    const ctxAnnuale = document.getElementById('graficoAnnuale').getContext('2d');
    new Chart(ctxAnnuale, {
        type: 'doughnut',
        data: {
            labels: ['Uscite', 'Rimanenza'],
            datasets: [{
                data: [usciteAnnuali, entrateNetteAnnuali - usciteAnnuali],
                backgroundColor: coloriGrafico,
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } }
        }
    });
}

// Avviamo tutto
initApp();
// --- 3. COMUNICAZIONE CON PYTHON (BACKEND) ---
async function inviaDatiTasse() {
    const lordo = document.getElementById('input-lordo').value;
    const regime = document.getElementById('select-regime').value;
    const risultatoTesto = document.getElementById('risultato-tasse');
    
    // Recuperiamo l'ID dell'utente loggato da Clerk
    const utenteId = window.Clerk.user.id;

    if (!lordo || lordo <= 0) {
        alert("Inserisci un importo valido!");
        return;
    }

    risultatoTesto.style.color = 'black';
    risultatoTesto.innerText = "Calcolo in corso...";

    try {
        // Chiamiamo la Serverless Function Python su Vercel
        const response = await fetch('/api/tasse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                lordo: lordo,
                regime: regime,
                user_id: utenteId
            })
        });

        const data = await response.json();
        
        if (data.successo) {
            risultatoTesto.style.color = '#34c759'; // Verde
            risultatoTesto.innerText = `Netto: €${data.netto_rimanente.toFixed(2)} (Salvato nel Database!)`;
        } else {
            risultatoTesto.style.color = '#ff3b30'; // Rosso
            risultatoTesto.innerText = "Errore nel calcolo. Riprova.";
        }
    } catch (error) {
        risultatoTesto.style.color = '#ff3b30';
        risultatoTesto.innerText = "Errore di connessione al server.";
    }
}