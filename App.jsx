import React, { useEffect, useState } from 'react'
import { initializeApp } from 'firebase/app'
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from 'firebase/auth'
import { getFirestore, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore'
import { firebaseConfig } from './firebase'

// init
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)

export default function App() {
  const [user, setUser] = useState(null)
  useEffect(() => onAuthStateChanged(auth, u => setUser(u)), [])
  return (
    <div className="app">
      <Header user={user} auth={auth} />
      <Main user={user} db={db} />
    </div>
  )
}

function Header({ user, auth }) {
  const [view, setView] = useState('home')
  // expose a custom event so Main can listen for nav changes
  useEffect(() => {
    const handler = (e) => setView(e.detail)
    window.addEventListener('nav', handler)
    return () => window.removeEventListener('nav', handler)
  }, [])
  return (
    <div className="header">
      <div className="logo">OmOnDiSaM</div>
      <div>
        <div className="title">Words by OmOnDiSaM</div>
        <div className="sub">Vintage brown · private poetry</div>
      </div>
      <nav style={{marginLeft:'24px'}}>
        <button className="btn" onClick={() => window.dispatchEvent(new CustomEvent('nav', {detail:'home'}))}>Home</button>
        <button className="btn" style={{marginLeft:8}} onClick={() => window.dispatchEvent(new CustomEvent('nav', {detail:'poems'}))}>Poems</button>
        <button className="btn" style={{marginLeft:8}} onClick={() => window.dispatchEvent(new CustomEvent('nav', {detail:'about'}))}>About</button>
      </nav>
      <div style={{marginLeft:'auto'}}>
        {user ? <button className="btn" onClick={() => signOut(auth)}>Sign out</button> : null}
      </div>
    </div>
  )
}

function Main({ user, db }) {
  const [view, setView] = useState('home')
  useEffect(() => {
    const handler = (e) => setView(e.detail)
    window.addEventListener('nav', handler)
    return () => window.removeEventListener('nav', handler)
  }, [])

  return (
    <div style={{marginTop:18}}>
      {view === 'home' && <Home user={user} />}
      {view === 'poems' && <Poems db={db} user={user} />}
      {view === 'about' && <About />}
    </div>
  )
}

function Home({ user }){
  return (
    <div>
      <div style={{fontSize:18, fontWeight:700}}>Welcome</div>
      <p style={{marginTop:8}}>Soft heart Infinite</p>
      <p style={{marginTop:12}}>A private corner for poems that remember and heal. If you are the owner sign in to publish and manage your work.</p>
      <div style={{marginTop:16}} className="small">Quick access</div>
      <div style={{marginTop:10}}>
        <button className="btn" onClick={() => window.dispatchEvent(new CustomEvent('nav', {detail:'poems'}))}>View Poems</button>
      </div>
    </div>
  )
}

function Poems({ db, user }){
  const [poems, setPoems] = useState([])
  const [selected, setSelected] = useState(null)

  useEffect(()=>{
    // Try to read poems from Firestore if available otherwise generate placeholders locally
    let unsub = () => {}
    try {
      const q = query(collection(db,'poems'), orderBy('createdAt','desc'))
      unsub = onSnapshot(q, snap => {
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }))
        if(docs.length) setPoems(docs)
      })
    } catch(e) {
      # ignore if firebase not configured during local dev
      console.log('firebase not configured or offline')
    }
    # if no poems in firestore show placeholders
    if(!poems.length) {
      const placeholders = Array.from({length:20}).map((_,i)=> ({
        id: 'p'+(i+1),
        title: `Poem ${i+1}`,
        body: i < 10 ? `"Coming soon..."\nA soft space for thoughts not yet written.` : `"Coming soon..."\nMore moments to unfold with time.`
      }))
      setPoems(placeholders)
    }
    return () => unsub()
  }, [])

  return (
    <div>
      <div style={{fontWeight:700, fontSize:18}}>Poems</div>
      <p className="small" style={{marginTop:8}}>A collection of placeholders — replace them with your work when ready.</p>
      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginTop:12}}>
        {poems.map(p=> (
          <div key={p.id} className="poem" style={{cursor:'pointer'}} onClick={()=> setSelected(p)}>
            <div style={{fontWeight:700}}>{p.title}</div>
            <div style={{marginTop:8, color:'#6b4a2a'}}>{p.body.split('\n')[0]}</div>
            <div className="signature">— OmondiSam</div>
          </div>
        ))}
      </div>

      {selected && (
        <div style={{marginTop:18}} className="poem">
          <div style={{fontWeight:700, fontSize:16}}>{selected.title}</div>
          <pre style={{whiteSpace:'pre-wrap', marginTop:8}}>{selected.body.replace(/\n/g,'\n')}</pre>
          <div className="signature">— OmondiSam</div>
          <div style={{marginTop:10}}>
            <button className="btn" onClick={()=> setSelected(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  )
}

function About(){
  return (
    <div>
      <div style={{fontWeight:700, fontSize:18}}>About</div>
      <div style={{marginTop:12}}>
        <p><em>Soft words, quiet hearts.</em></p>
        <p>Here I write from moments that stay long after they have passed.</p>
        <p>Each poem is a reflection of time, of love, of stillness and becoming.</p>
        <p>Not everything is meant to be loud; sometimes the softest things are the ones that echo the longest.</p>
        <p style={{marginTop:12, fontWeight:700}}>OmondiSam</p>
      </div>
    </div>
  )
}
