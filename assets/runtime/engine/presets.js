// Each preset selects a reusable family, tint, and initial preview time.
// Animation, particle state and geometry come exclusively from the source effect.
export const pilots=[
 ['melee/double-slash','交叉双斩',0x42d8ff,.12],
 ['melee/claw-swipe','三连爪击',0xff391c,.23],
 ['melee/dagger-flurry','匕首连击',0xc991ff,.3],
 ['melee/spear-sweep','长枪横扫',0x64ffc4,.15],
 ['lightning/ball-lightning','球形闪电',0x8274ff,.2],
 ['lightning/spark-arc','双极电弧',0x58bdff,.68],
 ['lightning/zap-hit','接触电击',0xaf64ff,.095],
 ['impacts/crit-hit','暴击',0xff5018,.04],
 ['impacts/parry','招架',0xffce5c,.065],
 ['impacts/bullet-impact','弹击',0xff8a2c,.03],
 ['impacts/ricochet','跳弹',0xffac4b,.055],
].map(([id,label,color,start])=>{
 const category=id.split('/')[0]
 return {id,label,start,category,kind:{melee:6,lightning:7,impacts:8}[category],
 tint:[16,8,0].map(shift=>((color>>shift)&255)/255)}
})
