float map(vec3 p){ gid=0; float a=atan(p.z,p.x); float R0=1.10+.07*sin(a*2.+.6)+.05*sin(a*5.+1.); float d=cyl(p-vec3(0,.02*sin(p.x*3.),0),R0,.235,.20); if(d>.25) return d-.15; return d-crust(p,5.2)*.125; }
M mat(int id,vec3 p,vec3 n){ return M(crustCol(p,5.2,0.),.42,.05,.05); }
