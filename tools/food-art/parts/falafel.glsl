float map(vec3 p){ gid=0; float d=ell(p,vec3(.80,.66,.80)); if(d>.2) return d-.1; return (d-crust(p+4.,6.5)*.085)*.85; }
M mat(int id,vec3 p,vec3 n){ float c=crust(p+4.,6.5); vec3 a=mix(vec3(.16,.065,.018),vec3(.46,.24,.06),smoothstep(-.2,.35,c)); a=mix(a,vec3(.34,.38,.09),smoothstep(.62,.72,vn(p*13.))*.7); a=mix(a,vec3(.82,.62,.34),smoothstep(.82,.88,vn(p*20.+4.))*.7); return M(a,.5,.04,.04); }
