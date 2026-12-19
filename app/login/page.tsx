export default function Login(){return(<main style={{display:"grid",placeItems:"center",minHeight:"100vh"}}>
<form method="post" action="/api/login" style={{display:"grid",gap:12,width:280}}>
<h1>Sign in</h1><input name="password" type="password" placeholder="Password" required style={{padding:10}}/>
<button style={{padding:10,background:"#0B7A75",color:"#fff",border:0,borderRadius:6}}>Sign in</button></form></main>);}
