float gg; float map(vec3 p){ gid=0; float d=dome(p,.56,.34); if(d>.25) return d-.12; float g=grains(p+vec3(1.,7.,2.),6.,.95,.075,gg); return min(smax(g,d-.07,.02),d+.06)*.85; }
M mat(int id,vec3 p,vec3 n){ return M(gg>.55?mix(vec3(.45,.55,.10),vec3(.66,.72,.24),fbm(p*7.)):vec3(.86,.62,.26),.35,.045,.15); }
