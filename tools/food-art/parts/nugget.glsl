float map(vec3 p){ gid=0; float a=atan(p.z,p.x); float d=ell(p,vec3(.92+.08*sin(a*2.+1.)+.05*sin(a*5.),.40,.74+.07*sin(a*3.))); d*=.85; if(d>.25) return d-.13; return d-crust(p+4.,7.5)*.075; }
M mat(int id,vec3 p,vec3 n){ return M(crustCol(p+4.,7.5,0.),.45,.045,.05); }
