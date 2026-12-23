#ifndef RC
#define RC vec3(.95,.90,.78)
#endif
float gg; float map(vec3 p){ gid=0; float d=dome(p,.98,.46+.06*sin(p.x*3.)); if(d>.15) return d-.07; float g=grains(p+2.,9.,.42,.20,gg); return min(smax(g,d-.05,.02),d+.03)*.9; }
M mat(int id,vec3 p,vec3 n){ float y=smoothstep(.55,.62,gg); vec3 c=RC*(.86+.2*gg); c=mix(c,vec3(.93,.58,.06),smoothstep(.72,.74,gg)*YEL); return M(c,.4,.045,.22); }
