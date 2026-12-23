float map(vec3 p){ gid=0; float d=hollow(p,.72,1.10,.32,.022); d=min(d,tor(p-vec3(0,.32,0),1.11,.035)); return d; }
M mat(int id,vec3 p,vec3 n){ return M(vec3(.035,.032,.03),.28,.06,0.); }
