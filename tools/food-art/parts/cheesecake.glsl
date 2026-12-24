float wedge(vec3 p){ vec2 q=vec2(p.x+.95,abs(p.z)); vec2 n=normalize(vec2(-.42,1.)); return max(dot(q,n),length(q)-1.95); }
float map(vec3 p){ gid=0; float w=wedge(p); float d=
#ifdef CRUST
 smax(w-.012,abs(p.y)-.09,.04)-crust(p,11.)*.03;
#else
 smax(w,abs(p.y)-.36,.05)-.006*fbm(p*9.);
#endif
 return d*.85; }
M mat(int id,vec3 p,vec3 n){
#ifdef CRUST
 return M(mix(vec3(.42,.19,.06),vec3(.72,.42,.17),fbm(p*13.)),.6,.035,.04);
#else
 vec3 c=vec3(.97,.90,.71); float t=smoothstep(.31,.35,p.y+(fbm(p*3.)-.5)*.05); c=mix(c,mix(vec3(.88,.60,.25),vec3(.72,.38,.11),fbm(p*2.5)),t); return M(c,.35,.045,.25);
#endif
}
