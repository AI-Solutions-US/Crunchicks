float map(vec3 p){ gid=0; float a=atan(p.z,p.x); float d=length(p)-.72; d=min(d,ell(p+vec3(0,.42,0),vec3(.80+.05*sin(a*7.),.20,.80+.05*sin(a*5.)))); return (d-(fbm(p*vec3(4.,9.,4.))-.5)*.13)*.8; }
M mat(int id,vec3 p,vec3 n){ vec3 c=mix(GA,GB,fbm(p*4.)); c=mix(c,GS,smoothstep(.70,.76,vn(p*9.))*GK); return M(c,.38,.045,.2); }
