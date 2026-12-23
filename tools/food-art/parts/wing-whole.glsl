float map(vec3 p){ gid=0; float d=cap(p,vec3(-.95,.0,.28),vec3(-.12,.12,-.26),.34,.20); d=smin(d,cap(p,vec3(-.12,.12,-.26),vec3(.60,.0,.26),.22,.20),.16); d=smin(d,cap(p,vec3(.60,.0,.26),vec3(1.04,.06,-.16),.15,.06),.12); if(d>.3) return d-.2; return d-crust(p+1.,6.)*.12; }
M mat(int id,vec3 p,vec3 n){ return M(crustCol(p+1.,6.,0.),.42,.05,.05); }
