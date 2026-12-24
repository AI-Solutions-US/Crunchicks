float map(vec3 p){ gid=0; float d=hollow(p,.44,.62,.58,.012); d=min(d,tor(p-vec3(0,.58,0),.63,.026)); return max(d,SIDE*p.z); }
M mat(int id,vec3 p,vec3 n){ return M(vec3(.96,.97,.97),.06,.10,.5); }
