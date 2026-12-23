float gg; float map(vec3 p){ gid=0; float d=dome(p,.70,.34); if(d>.2) return d-.09; float g=grains(p+5.,4.2,.24,.27,gg); return min(smax(g,d-.05,.03),d+.06)*.9; }
M mat(int id,vec3 p,vec3 n){ return M(mix(vec3(.34,.055,.03),vec3(.50,.13,.06),gg)*(.8+.4*fbm(p*8.)),.16,.06,.08); }
