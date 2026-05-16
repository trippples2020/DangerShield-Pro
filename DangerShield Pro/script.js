
// ============ STATE ============
const S={
    tab:'live',
    loc:'home',
    wfMode:'bw',
    subjectCount:0,
    subjects:[],
    contacts:[],
    zones:[],
    threats:[],
    notifs:[],
    isDanger:false,
    isFollower:false,
    selectedRoute:0,
    selectedPlan:'pro',
    smsEnabled:{},
    mapZoom:1,
    mapView:'normal',
    zTool:'rect',
    animIds:{},
    frameCount:0,
    lastFPS:0
};

// Location configs
const LOCATIONS={
    home:{label:'HOME',coords:'40.7128°N 74.0060°W',color:[0,230,118],rooms:['Living Room','Kitchen','Bedroom','Bathroom','Office','Hallway'],dangerLevel:0},
    street:{label:'STREET',coords:'40.7135°N 74.0055°W',color:[255,145,0],rooms:['Road','Sidewalk','Crosswalk','Alley','Corner','Intersection'],dangerLevel:1},
    office:{label:'OFFICE BUILDING',coords:'40.7580°N 73.9855°W',color:[41,121,255],rooms:['Lobby','Floor 1','Floor 2','Conference','Cafeteria','Parking'],dangerLevel:0},
    mall:{label:'SHOPPING MALL',coords:'40.7500°N 74.0000°W',color:[213,0,249],rooms:['Main Hall','Food Court','Shop Row A','Entrance','Parking','Exit'],dangerLevel:1},
    parking:{label:'PARKING LOT',coords:'40.7120°N 74.0070°W',color:[255,145,0],rooms:['Level B1','Level B2','Ramp','Exit','Security Booth','Car Park'],dangerLevel:2},
    park:{label:'PARK',coords:'40.7829°N 73.9654°W',color:[57,255,20],rooms:['Main Path','Garden','Lake Side','Bench Area','Fountain','Exit Gate'],dangerLevel:0},
    danger:{label:'DANGER ZONE',coords:'40.7200°N 74.0100°W',color:[255,23,68],rooms:['Zone A','Zone B','Restricted','Hot Spot','Alert Area','Perimeter'],dangerLevel:3}
};

// ============ INIT ============
function init(){
    initData();
    renderAll();
    startLiveWF();
    startRadar();
    updateTime();
    setInterval(updateTime,1000);
    setInterval(()=>{
        if(S.tab==='dashboard') updateThreats();
    },5000);
    if('Notification' in window && Notification.permission==='default') Notification.requestPermission();
}

function initData(){
    S.contacts=[
        {id:1,name:'Mom',phone:'+1 555 0101',rel:'mother',prio:'high',sms:'yes',color:'#ff6b9d',emoji:'👩'},
        {id:2,name:'Dad',phone:'+1 555 0102',rel:'father',prio:'high',sms:'yes',color:'#4fc3f7',emoji:'👨'},
        {id:3,name:'Sarah',phone:'+1 555 0103',rel:'sibling',prio:'medium',sms:'yes',color:'#81c784',emoji:'👫'},
        {id:4,name:'Mike',phone:'+1 555 0104',rel:'friend',prio:'low',sms:'no',color:'#ffb74d',emoji:'🤝'},
        {id:5,name:'Emma',phone:'+1 555 0105',rel:'spouse',prio:'high',sms:'yes',color:'#ce93d8',emoji:'💑'},
        {id:6,name:'Officer Jake',phone:'+1 555 0999',rel:'guardian',prio:'high',sms:'yes',color:'#ff7043',emoji:'👮'},
    ];
    S.zones=[
        {id:1,name:'Front Entrance',type:'restricted',active:true,color:'#ff1744',sms:'all'},
        {id:2,name:'Backyard',type:'monitor',active:true,color:'#ff9100',sms:'high'},
        {id:3,name:'Living Room',type:'safe',active:true,color:'#00e676',sms:'none'},
        {id:4,name:'Office Area',type:'restricted',active:false,color:'#ff1744',sms:'all'},
    ];
    S.threats=[
        {id:1,name:'Suspicious Activity',type:'high',dist:'0.3km',time:'12 min',icon:'⚠️',meta:'Group of 3 moving toward you'},
        {id:2,name:'Road Hazard',type:'med',dist:'1.2km',time:'28 min',icon:'🚧',meta:'Construction zone ahead'},
        {id:3,name:'Storm Alert',type:'low',dist:'5km',time:'45 min',icon:'⛈️',meta:'Severe weather approaching'},
    ];
    S.notifs=[
        {id:1,title:'🚨 Zone Breach!',desc:'Someone entered Front Entrance. SMS sent.',time:'2 min ago',type:'danger',unread:true},
        {id:2,title:'⚠️ Threat Ahead',desc:'Suspicious activity 0.3km. 12 min ETA.',time:'5 min ago',type:'danger',unread:true},
        {id:3,title:'👁️ Follower Alert',desc:'Follower for 10 min. SMS sent to Mom, Dad.',time:'12 min ago',type:'danger',unread:true},
        {id:4,title:'✅ Safe Zone',desc:'You entered Living Room safe zone.',time:'20 min ago',type:'normal',unread:false},
        {id:5,title:'📤 SMS Sent',desc:'Auto SMS delivered to 4 contacts.',time:'25 min ago',type:'normal',unread:true},
    ];
    S.contacts.forEach(c=>{S.smsEnabled[c.id]=c.sms==='yes';});
}

// ============ LIVE WIREFRAME ============
function startLiveWF(){
    const canvas=document.getElementById('liveWF');
    if(!canvas) return;
    const container=document.getElementById('liveWFContainer');
    canvas.width=container.clientWidth;
    canvas.height=Math.min(container.clientWidth*0.55,500);
    canvas.style.height=canvas.height+'px';
    const ctx=canvas.getContext('2d');
    cancelAnimationFrame(S.animIds.liveWF);
    liveWFLoop(ctx,canvas.width,canvas.height);
}

function liveWFLoop(ctx,w,h){
    const t=Date.now()/1000;
    S.frameCount++;

    // FPS tracking
    if(S.frameCount%60===0){
        S.lastFPS=Math.round(1000/(performance.now()-S.lastFPSTime||16.7));
        S.lastFPSTime=performance.now();
    }

    ctx.clearRect(0,0,w,h);

    const loc=LOCATIONS[S.loc]||LOCATIONS.home;
    const m=S.wfMode;

    // Background
    const bgColors={
        bw:'#000000',
        transparent:'rgba(0,0,20,0.8)',
        night:'#000a00',
        '3d':'#020210',
        thermal:'#0a0005',
        neon:'#000510'
    };
    ctx.fillStyle=bgColors[m]||'#000';
    ctx.fillRect(0,0,w,h);

    // Line color per mode
    const lineColors={
        bw:'255,255,255',
        transparent:'100,200,255',
        night:'57,255,20',
        '3d':'0,255,245',
        thermal:'255,60,0',
        neon:'180,0,255'
    };
    const lc=lineColors[m]||lineColors.bw;

    // Draw the location-specific environment
    drawEnvironment(ctx,w,h,lc,t,loc,m);

    // Draw subjects
    S.subjects.forEach((subj,i)=>{
        subj.x+=subj.vx; subj.y+=subj.vy;
        if(subj.x<w*.08||subj.x>w*.92) subj.vx*=-1;
        if(subj.y<h*.25||subj.y>h*.72) subj.vy*=-1;
        drawSubject(ctx,subj.x,subj.y,h*.3,lc,m,t,i);
    });

    // Draw user position
    drawUserMarker(ctx,w/2,h*.55,lc,t);

    // Follower
    if(S.isFollower){
        const fx=w*.52+Math.sin(t*.6)*40;
        const fy=h*.6+Math.cos(t*.4)*20;
        drawSubject(ctx,fx,fy,h*.28,'255,23,68',m,t,99);
        // Follower label
        ctx.font=`bold 10px JetBrains Mono, monospace`;
        ctx.fillStyle='rgba(255,23,68,0.9)';
        ctx.fillText('⚠ FOLLOWER',fx-30,fy-h*.15);
        // Line to user
        ctx.strokeStyle='rgba(255,23,68,0.3)';
        ctx.lineWidth=1;
        ctx.setLineDash([5,5]);
        ctx.beginPath(); ctx.moveTo(w/2,h*.55); ctx.lineTo(fx,fy); ctx.stroke();
        ctx.setLineDash([]);
    }

    // Thermal colour mapping overlay
    if(m==='thermal'){
        drawThermalOverlay(ctx,w,h,t);
    }

    // Neon glow overlay
    if(m==='neon'){
        drawNeonOverlay(ctx,w,h,lc,t);
    }

    // Night vision noise
    if(m==='night'){
        for(let i=0;i<400;i++){
            ctx.fillStyle=`rgba(57,255,20,${Math.random()*.02})`;
            ctx.fillRect(Math.random()*w,Math.random()*h,1,1);
        }
    }

    // Danger zone red flash
    if(S.isDanger){
        ctx.fillStyle=`rgba(255,23,68,${0.04+Math.sin(t*4)*0.03})`;
        ctx.fillRect(0,0,w,h);
    }

    // Update HUD values
    updateHUD(t,loc);

    if(S.tab==='live') S.animIds.liveWF=requestAnimationFrame(()=>liveWFLoop(ctx,w,h));
}

function drawEnvironment(ctx,w,h,lc,t,loc,m){
    const alpha=m==='transparent'?0.18:0.25;
    const la=m==='transparent'?0.08:0.12;

    // Floor grid (perspective)
    ctx.strokeStyle=`rgba(${lc},${la})`;
    ctx.lineWidth=1;
    const floorY=h*.65;
    for(let i=0;i<=20;i++){
        const x=i/20;
        // Vertical lines (perspective)
        ctx.beginPath();
        ctx.moveTo(w*x,floorY);
        const px=w/2+(x-.5)*w*3;
        ctx.lineTo(px,h);
        ctx.stroke();
    }
    for(let i=0;i<=8;i++){
        const y=floorY+i*(h-floorY)/8;
        const spread=(i/8)*.8;
        ctx.beginPath();
        ctx.moveTo(w*(0.5-spread),y);
        ctx.lineTo(w*(0.5+spread),y);
        ctx.stroke();
    }

    // Location-specific room/environment drawing
    const roomLayout=loc.rooms||[];
    const envType=S.loc;

    if(envType==='home'){
        drawHomeEnv(ctx,w,h,lc,alpha,la,t,roomLayout);
    } else if(envType==='street'){
        drawStreetEnv(ctx,w,h,lc,alpha,la,t,roomLayout);
    } else if(envType==='office'){
        drawOfficeEnv(ctx,w,h,lc,alpha,la,t,roomLayout);
    } else if(envType==='mall'){
        drawMallEnv(ctx,w,h,lc,alpha,la,t,roomLayout);
    } else if(envType==='parking'){
        drawParkingEnv(ctx,w,h,lc,alpha,la,t,roomLayout);
    } else if(envType==='park'){
        drawParkEnv(ctx,w,h,lc,alpha,la,t,roomLayout);
    } else if(envType==='danger'){
        drawDangerEnv(ctx,w,h,lc,alpha,la,t,roomLayout);
    }
}

function drawHomeEnv(ctx,w,h,lc,a,la,t,rooms){
    ctx.strokeStyle=`rgba(${lc},${a})`;
    ctx.lineWidth=1.5;
    // Outer walls
    ctx.strokeRect(w*.08,h*.08,w*.84,h*.57);
    // Inner walls
    ctx.strokeStyle=`rgba(${lc},${la})`;
    ctx.beginPath();
    ctx.moveTo(w*.5,h*.08); ctx.lineTo(w*.5,h*.65);
    ctx.moveTo(w*.08,h*.35); ctx.lineTo(w*.92,h*.35);
    ctx.stroke();
    // Door
    ctx.strokeStyle=`rgba(${lc},${a*.7})`;
    ctx.strokeRect(w*.44,h*.6,w*.12,h*.05);
    // Windows
    ctx.strokeRect(w*.12,h*.1,w*.15,h*.1);
    ctx.strokeRect(w*.72,h*.1,w*.15,h*.1);
    // Furniture wireframes
    // Sofa
    ctx.strokeRect(w*.12,h*.4,w*.3,h*.1);
    // Table
    ctx.strokeRect(w*.57,h*.38,w*.2,h*.12);
    // Bed
    ctx.strokeRect(w*.1,h*.12,w*.28,h*.18);
    // Room labels
    ctx.fillStyle=`rgba(${lc},0.3)`;
    ctx.font='9px JetBrains Mono, monospace';
    rooms.slice(0,4).forEach((r,i)=>{
        const x=[w*.18,w*.62,w*.18,w*.62][i];
        const y=[h*.25,h*.25,h*.56,h*.56][i];
        ctx.fillText(r,x,y);
    });
}

function drawStreetEnv(ctx,w,h,lc,a,la,t,rooms){
    ctx.strokeStyle=`rgba(${lc},${a})`;
    ctx.lineWidth=2;
    // Road
    ctx.strokeRect(w*.2,h*.2,w*.6,h*.4);
    // Sidewalk markings
    ctx.lineWidth=1;
    ctx.strokeStyle=`rgba(${lc},${la})`;
    for(let i=0;i<8;i++){
        const x=w*.2+i*(w*.6/8);
        ctx.beginPath(); ctx.moveTo(x,h*.55); ctx.lineTo(x,h*.62); ctx.stroke();
    }
    // Buildings sides
    ctx.strokeStyle=`rgba(${lc},${a*.5})`;
    ctx.strokeRect(w*.02,h*.08,w*.14,h*.5);
    ctx.strokeRect(w*.84,h*.08,w*.14,h*.5);
    ctx.strokeRect(w*.1,h*.08,w*.05,h*.45);
    ctx.strokeRect(w*.85,h*.08,w*.05,h*.45);
    // Street lamp poles
    [[w*.3,h*.62],[w*.5,h*.62],[w*.7,h*.62]].forEach(p=>{
        ctx.beginPath(); ctx.moveTo(p[0],p[1]); ctx.lineTo(p[0],h*.35);
        ctx.lineTo(p[0]+8,h*.3); ctx.stroke();
        ctx.beginPath(); ctx.arc(p[0]+8,h*.28,4,0,Math.PI*2); ctx.stroke();
    });
    // Dashed center line
    ctx.setLineDash([8,8]);
    ctx.beginPath(); ctx.moveTo(w*.2,h*.4); ctx.lineTo(w*.8,h*.4); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle=`rgba(${lc},0.25)`;
    ctx.font='9px JetBrains Mono, monospace';
    rooms.slice(0,3).forEach((r,i)=>{
        ctx.fillText(r,w*.25+i*w*.18,h*.42);
    });
}

function drawOfficeEnv(ctx,w,h,lc,a,la,t,rooms){
    ctx.strokeStyle=`rgba(${lc},${a})`;
    ctx.lineWidth=1.5;
    // Main structure
    ctx.strokeRect(w*.06,h*.06,w*.88,h*.58);
    // Floor dividers
    ctx.strokeStyle=`rgba(${lc},${la})`;
    ctx.lineWidth=1;
    for(let i=1;i<4;i++){
        ctx.beginPath(); ctx.moveTo(w*.06+i*(w*.88/4),h*.06); ctx.lineTo(w*.06+i*(w*.88/4),h*.64); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(w*.06,h*.35); ctx.lineTo(w*.94,h*.35); ctx.stroke();
    // Desks
    ctx.strokeStyle=`rgba(${lc},${a*.5})`;
    [[.1,.12],[.33,.12],[.55,.12],[.75,.12],
     [.1,.4],[.33,.4],[.55,.4],[.75,.4]].forEach(d=>{
        ctx.strokeRect(w*d[0],h*d[1],w*.15,h*.1);
    });
    // Elevator
    ctx.strokeRect(w*.4,h*.06,w*.08,h*.15);
    ctx.fillStyle=`rgba(${lc},0.25)`;
    ctx.font='9px JetBrains Mono, monospace';
    rooms.slice(0,4).forEach((r,i)=>{
        const x=[w*.1,w*.35,w*.58,w*.78][i];
        ctx.fillText(r,x,h*.55);
    });
}

function drawMallEnv(ctx,w,h,lc,a,la,t,rooms){
    ctx.strokeStyle=`rgba(${lc},${a})`;
    ctx.lineWidth=2;
    ctx.strokeRect(w*.04,h*.06,w*.92,h*.58);
    ctx.strokeStyle=`rgba(${lc},${la})`;
    ctx.lineWidth=1;
    // Shop rows
    for(let i=0;i<6;i++){
        ctx.strokeRect(w*.06+i*(w*.14),h*.08,w*.12,h*.2);
        ctx.strokeRect(w*.06+i*(w*.14),h*.42,w*.12,h*.2);
    }
    // Center hall
    ctx.beginPath(); ctx.moveTo(w*.04,h*.3); ctx.lineTo(w*.96,h*.3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w*.04,h*.38); ctx.lineTo(w*.96,h*.38); ctx.stroke();
    // Escalators
    ctx.strokeStyle=`rgba(${lc},${a*.7})`;
    ctx.strokeRect(w*.44,h*.28,w*.12,h*.12);
    ctx.fillStyle=`rgba(${lc},0.25)`;
    ctx.font='9px JetBrains Mono, monospace';
    rooms.slice(0,4).forEach((r,i)=>{
        ctx.fillText(r,w*.08+i*(w*.2),h*.32);
    });
}

function drawParkingEnv(ctx,w,h,lc,a,la,t,rooms){
    ctx.strokeStyle=`rgba(${lc},${a})`;
    ctx.lineWidth=2;
    ctx.strokeRect(w*.04,h*.06,w*.92,h*.58);
    ctx.strokeStyle=`rgba(${lc},${la})`;
    ctx.lineWidth=1;
    // Parking spaces
    for(let i=0;i<8;i++){
        ctx.strokeRect(w*.05+i*(w*.11),h*.1,w*.1,h*.18);
        ctx.strokeRect(w*.05+i*(w*.11),h*.36,w*.1,h*.18);
    }
    // Drive lane
    ctx.setLineDash([6,6]);
    ctx.beginPath(); ctx.moveTo(w*.04,h*.3); ctx.lineTo(w*.96,h*.3); ctx.stroke();
    ctx.setLineDash([]);
    // Pillars
    [[.1,.15],[.3,.15],[.5,.15],[.7,.15],[.9,.15],
     [.1,.55],[.3,.55],[.5,.55],[.7,.55],[.9,.55]].forEach(p=>{
        ctx.strokeRect(w*p[0]-3,h*p[1]-3,6,h*.08);
    });
    // Cars (wireframe boxes)
    ctx.strokeStyle=`rgba(${lc},${a*.4})`;
    [[.06,.11],[.17,.11],[.39,.37],[.62,.11]].forEach(c=>{
        ctx.strokeRect(w*c[0],h*c[1],w*.09,h*.15);
    });
    ctx.fillStyle=`rgba(${lc},0.25)`;
    ctx.font='9px JetBrains Mono, monospace';
    rooms.slice(0,2).forEach((r,i)=>{
        ctx.fillText(r,w*.2+i*w*.4,h*.33);
    });
}

function drawParkEnv(ctx,w,h,lc,a,la,t,rooms){
    ctx.strokeStyle=`rgba(${lc},${a*.5})`;
    ctx.lineWidth=1.5;
    // Paths
    ctx.beginPath();
    ctx.moveTo(w*.1,h*.4); ctx.bezierCurveTo(w*.3,h*.2,w*.6,h*.5,w*.9,h*.3); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w*.2,h*.6); ctx.bezierCurveTo(w*.4,h*.7,w*.6,h*.35,w*.8,h*.6); ctx.stroke();
    // Trees (wireframe circles with trunk)
    [[.15,.25],[.35,.2],[.55,.18],[.75,.22],[.88,.3],[.2,.6],[.6,.65],[.82,.58]].forEach(tr=>{
        ctx.strokeStyle=`rgba(${lc},${a})`;
        ctx.beginPath(); ctx.arc(w*tr[0],h*tr[1],w*.04,0,Math.PI*2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(w*tr[0],h*tr[1]+w*.04);
        ctx.lineTo(w*tr[0],h*tr[1]+w*.08); ctx.stroke();
        // Inner circles (branches)
        ctx.strokeStyle=`rgba(${lc},${la})`;
        ctx.beginPath(); ctx.arc(w*tr[0],h*tr[1],w*.025,0,Math.PI*2); ctx.stroke();
        ctx.beginPath(); ctx.arc(w*tr[0],h*tr[1],w*.01,0,Math.PI*2); ctx.stroke();
    });
    // Lake
    ctx.strokeStyle=`rgba(${lc},${la})`;
    ctx.beginPath(); ctx.ellipse(w*.5,h*.45,w*.12,h*.1,0,0,Math.PI*2); ctx.stroke();
    // Bench
    ctx.strokeStyle=`rgba(${lc},${a*.5})`;
    ctx.strokeRect(w*.4,h*.38,w*.08,h*.03);
    ctx.fillStyle=`rgba(${lc},0.2)`;
    ctx.font='9px JetBrains Mono, monospace';
    rooms.slice(0,3).forEach((r,i)=>{
        ctx.fillText(r,w*.15+i*w*.25,h*.15);
    });
}

function drawDangerEnv(ctx,w,h,lc,a,la,t,rooms){
    // Dramatic danger zone
    ctx.strokeStyle=`rgba(255,23,68,${a})`;
    ctx.lineWidth=2;
    ctx.strokeRect(w*.04,h*.06,w*.92,h*.58);
    // Warning diagonal stripes
    ctx.strokeStyle=`rgba(255,23,68,${la*.5})`;
    ctx.lineWidth=1;
    for(let i=-h;i<w+h;i+=30){
        ctx.beginPath(); ctx.moveTo(i,h*.06); ctx.lineTo(i+h,h*.64); ctx.stroke();
    }
    // Danger structures
    ctx.strokeStyle=`rgba(255,23,68,${a*.7})`;
    ctx.strokeRect(w*.1,h*.1,w*.25,h*.3);
    ctx.strokeRect(w*.6,h*.12,w*.28,h*.28);
    ctx.strokeRect(w*.35,h*.35,w*.2,h*.2);
    // Pulsing danger rings
    const pr=30+Math.sin(t*3)*10;
    ctx.strokeStyle=`rgba(255,23,68,${0.4+Math.sin(t*3)*0.2})`;
    ctx.lineWidth=2;
    ctx.beginPath(); ctx.arc(w*.5,h*.35,pr,0,Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w*.5,h*.35,pr*1.6,0,Math.PI*2); ctx.stroke();
    // Warning text
    ctx.fillStyle=`rgba(255,23,68,${0.6+Math.sin(t*2)*.3})`;
    ctx.font='bold 12px JetBrains Mono, monospace';
    ctx.fillText('⚠ DANGER ZONE ⚠',w*.28,h*.08);
    ctx.fillStyle=`rgba(255,23,68,0.3)`;
    ctx.font='9px JetBrains Mono, monospace';
    rooms.slice(0,4).forEach((r,i)=>{
        ctx.fillText(r,w*.12+i*w*.2,h*.52);
    });
}

function drawSubject(ctx,x,y,personH,lc,m,t,idx){
    const alpha=m==='transparent'?0.5:0.8;
    ctx.strokeStyle=`rgba(${lc},${alpha})`;
    ctx.lineWidth=1.5;

    if(m==='3d'){
        // 3D volumetric wireframe person
        const rot=t*.5+idx*.7;
        const d=Math.sin(rot)*10;
        // Head 3D
        for(let i=0;i<4;i++){
            ctx.beginPath();
            ctx.ellipse(x+d*.3,y-personH+12,12,12-i*2.5,0,0,Math.PI*2);
            ctx.stroke();
        }
        // Spine with depth
        ctx.beginPath();
        ctx.moveTo(x+d*.2,y-personH+24);
        ctx.bezierCurveTo(x+d*.25,y-personH+35,x+d*.15,y-personH+45,x+d*.1,y-personH*0.3);
        ctx.stroke();
        // Ribcage
        for(let i=0;i<5;i++){
            const ry=y-personH+28+i*9;
            ctx.beginPath();
            ctx.ellipse(x+d*.15,ry,(14-i*1.8)*(0.8+Math.sin(rot+i)*.2),4,0,0,Math.PI*2);
            ctx.stroke();
        }
        // Arms
        ctx.beginPath();
        ctx.moveTo(x-25+d,y-personH+50);
        ctx.quadraticCurveTo(x-10,y-personH+38,x+d*.2,y-personH+32);
        ctx.quadraticCurveTo(x+10,y-personH+38,x+25+d,y-personH+50);
        ctx.stroke();
        // Legs
        ctx.beginPath();
        ctx.moveTo(x-18,y+5);
        ctx.quadraticCurveTo(x-10,y-personH*.35,x+d*.1,y-personH*.3);
        ctx.quadraticCurveTo(x+10,y-personH*.35,x+18,y+5);
        ctx.stroke();
    } else if(m==='thermal'){
        // Thermal body glow
        const r=personH*.4;
        const g2=ctx.createRadialGradient(x,y-personH*.5,r*.1,x,y-personH*.5,r);
        g2.addColorStop(0,'rgba(255,255,100,0.6)');
        g2.addColorStop(0.3,'rgba(255,60,0,0.5)');
        g2.addColorStop(0.7,'rgba(150,0,0,0.3)');
        g2.addColorStop(1,'rgba(0,0,80,0)');
        ctx.beginPath(); ctx.arc(x,y-personH*.5,r,0,Math.PI*2);
        ctx.fillStyle=g2; ctx.fill();
        // Head highlight
        const gH=ctx.createRadialGradient(x,y-personH+12,2,x,y-personH+12,14);
        gH.addColorStop(0,'rgba(255,255,200,0.8)');
        gH.addColorStop(1,'rgba(255,100,0,0)');
        ctx.beginPath(); ctx.arc(x,y-personH+12,14,0,Math.PI*2);
        ctx.fillStyle=gH; ctx.fill();
        // Body outline
        draw2DPersonOutline(ctx,x,y,personH,lc,.4);
    } else if(m==='neon'){
        // Neon glow effect
        ctx.shadowColor=`rgba(${lc},0.8)`;
        ctx.shadowBlur=15;
        draw2DPersonOutline(ctx,x,y,personH,lc,.9);
        ctx.shadowBlur=0;
    } else {
        draw2DPersonOutline(ctx,x,y,personH,lc,alpha);
    }

    // Tracking box
    ctx.strokeStyle=`rgba(${lc},0.5)`;
    ctx.lineWidth=1;
    ctx.setLineDash([5,4]);
    ctx.strokeRect(x-30,y-personH-14,60,personH+28);
    ctx.setLineDash([]);
    ctx.fillStyle=`rgba(${lc},0.8)`;
    ctx.font='9px JetBrains Mono, monospace';
    ctx.fillText(`SUBJ-${idx+1}`,x-22,y-personH-18);
    ctx.fillText(`[${x.toFixed(0)},${y.toFixed(0)}]`,x-22,y+20);

    // Corner brackets on tracking box
    const bx=x-30, by=y-personH-14, bw=60, bh=personH+28;
    ctx.strokeStyle=`rgba(${lc},0.8)`;
    ctx.lineWidth=1.5;
    const cs=8;
    [[bx,by],[bx+bw,by],[bx,by+bh],[bx+bw,by+bh]].forEach((c,ci)=>{
        const sx=ci%2===0?1:-1, sy=ci<2?1:-1;
        ctx.beginPath();
        ctx.moveTo(c[0],c[1]+sy*cs); ctx.lineTo(c[0],c[1]); ctx.lineTo(c[0]+sx*cs,c[1]);
        ctx.stroke();
    });
}

function draw2DPersonOutline(ctx,x,y,h,lc,a){
    ctx.strokeStyle=`rgba(${lc},${a})`;
    ctx.lineWidth=1.5;
    // Head
    ctx.beginPath(); ctx.arc(x,y-h+12,11,0,Math.PI*2); ctx.stroke();
    // Neck
    ctx.beginPath(); ctx.moveTo(x,y-h+23); ctx.lineTo(x,y-h+30); ctx.stroke();
    // Shoulders to waist
    ctx.beginPath(); ctx.moveTo(x,y-h+30); ctx.lineTo(x,y-h*0.35); ctx.stroke();
    // Arms
    ctx.beginPath();
    ctx.moveTo(x-24,y-h+50); ctx.lineTo(x,y-h+32); ctx.lineTo(x+24,y-h+50); ctx.stroke();
    // Legs
    ctx.beginPath();
    ctx.moveTo(x-17,y+3); ctx.lineTo(x,y-h*0.35); ctx.lineTo(x+17,y+3); ctx.stroke();
    // Joints
    const joints=[[x,y-h+12],[x,y-h+32],[x-24,y-h+50],[x+24,y-h+50],[x,y-h*.35],[x-17,y+3],[x+17,y+3]];
    joints.forEach(j=>{
        ctx.beginPath(); ctx.arc(j[0],j[1],2.5,0,Math.PI*2);
        ctx.fillStyle=`rgba(${lc},0.45)`; ctx.fill();
    });
}

function drawUserMarker(ctx,x,y,lc,t){
    // Pulsing ring
    const pr=18+Math.sin(t*2.5)*6;
    ctx.beginPath(); ctx.arc(x,y,pr,0,Math.PI*2);
    ctx.strokeStyle=`rgba(${lc},${0.4-pr/80})`; ctx.lineWidth=1; ctx.stroke();

    // Inner ring
    ctx.beginPath(); ctx.arc(x,y,10,0,Math.PI*2);
    ctx.strokeStyle=`rgba(${lc},0.4)`; ctx.lineWidth=1.5; ctx.stroke();

    // Center
    ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2);
    ctx.fillStyle=`rgba(${lc},0.9)`; ctx.fill();

    // Diamond
    const ds=10+Math.sin(t*3)*2;
    ctx.strokeStyle=`rgba(${lc},0.7)`; ctx.lineWidth=1.5;
    ctx.beginPath();
    ctx.moveTo(x,y-ds); ctx.lineTo(x+ds,y);
    ctx.lineTo(x,y+ds); ctx.lineTo(x-ds,y); ctx.closePath(); ctx.stroke();

    // YOU label
    ctx.fillStyle=`rgba(${lc},0.8)`;
    ctx.font='bold 9px JetBrains Mono, monospace';
    ctx.fillText('YOU ▲',x-14,y-ds-10);
}

function drawThermalOverlay(ctx,w,h,t){
    // Thermal colour map gradient overlay
    for(let i=0;i<w;i+=4){
        const heat=Math.sin(i/w*Math.PI*3+t)*Math.cos(i/w*Math.PI*2)*0.3;
        ctx.fillStyle=`rgba(${Math.max(0,100+heat*200)},${Math.max(0,40-heat*80)},${Math.max(0,80-heat*160)},0.04)`;
        ctx.fillRect(i,0,4,h);
    }
}

function drawNeonOverlay(ctx,w,h,lc,t){
    // Neon grid lines
    ctx.shadowColor=`rgba(${lc},0.5)`;
    ctx.shadowBlur=8;
    ctx.strokeStyle=`rgba(${lc},0.05)`;
    ctx.lineWidth=1;
    for(let x=0;x<w;x+=40){
        ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke();
    }
    for(let y=0;y<h;y+=40){
        ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke();
    }
    ctx.shadowBlur=0;
}

// HUD update
function updateHUD(t,loc){
    const fps=document.getElementById('hudFPS');
    if(fps && S.frameCount%30===0){
        fps.textContent=Math.round(58+Math.sin(t)*2);
    }
    const subj=document.getElementById('hudSubj');
    if(subj) subj.textContent=S.subjects.length+(S.isFollower?1:0);
    const zone=document.getElementById('hudZone');
    if(zone) zone.textContent=loc.label;
    const tm=document.getElementById('hudTime');
    if(tm) tm.textContent=new Date().toTimeString().split(' ')[0];
    const thr=document.getElementById('hudThreat');
    if(thr){
        thr.textContent=S.isDanger?'DANGER!':'CLEAR';
        thr.style.color=S.isDanger?'var(--d)':'var(--s)';
    }
    const dist=document.getElementById('hudDist');
    if(dist) dist.textContent=(Math.sin(t*.3)*.5+.5).toFixed(1)+'m';

    // Bottom HUD
    const px=document.getElementById('posX');
    const py=document.getElementById('posY');
    const pspd=document.getElementById('posSpd');
    const phead=document.getElementById('posHead');
    if(px) px.textContent=(Math.sin(t*.1)*10+40.7128).toFixed(4);
    if(py) py.textContent=(Math.cos(t*.08)*10+74.006).toFixed(4);
    if(pspd) pspd.textContent=S.isDanger?'5.2 km/h':'0 km/h';
    const heads=['N 0°','NE 45°','E 90°','SE 135°','S 180°'];
    if(phead) phead.textContent=heads[Math.floor(t*.1)%heads.length];

    // Danger status
    const ds=document.getElementById('dangerStatus');
    if(ds){
        ds.innerHTML=S.isDanger?
            '<span style="color:var(--d);animation:pulse 1s infinite;">⚠ DANGER!</span>':
            '<span style="color:var(--s);">● SAFE</span>';
    }

    // Info boxes
    const iL=document.getElementById('infoLoc');
    const iS=document.getElementById('infoSubj');
    const iT=document.getElementById('infoThreat');
    const iTs=document.getElementById('infoThreatSub');
    const iM=document.getElementById('infoMode');
    const hd=document.getElementById('hudDist');
    if(iL) iL.textContent=loc.label;
    if(iS) iS.textContent=S.subjects.length+(S.isFollower?1:0);
    if(iT){
        iT.textContent=S.isDanger?'DANGER!':S.isFollower?'FOLLOWER':'CLEAR';
        iT.style.color=S.isDanger?'var(--d)':S.isFollower?'var(--w)':'var(--s)';
    }
    if(iTs) iTs.textContent=S.isDanger?'Danger zone active':S.isFollower?'Follower detected':'All zones secure';
    const modeNames={bw:'B&W 4K',transparent:'XRAY 4K',night:'NIGHT 4K','3d':'3D 4K',thermal:'THERMAL 4K',neon:'NEON 4K'};
    if(iM) iM.textContent=modeNames[S.wfMode]||'B&W 4K';
}

// ============ LOCATION SWITCH ============
function setLocation(loc,el){
    S.loc=loc;
    document.querySelectorAll('.loc-chip').forEach(c=>c.classList.remove('on'));
    if(el) el.classList.add('on');

    const cfg=LOCATIONS[loc];
    // Update HUD location bar
    const lb=document.getElementById('wfLocBar');
    if(lb) lb.textContent=`📍 ${cfg.label} — ${cfg.coords}`;
    const hz=document.getElementById('hudZone');
    if(hz) hz.textContent=cfg.label;

    // Update coords info
    const ic=document.getElementById('infoCoords');
    if(ic) ic.textContent=cfg.coords;

    // Auto danger on danger zone
    if(loc==='danger'){
        simDanger();
    } else if(S.isDanger && loc!=='danger'){
        simSafe();
    }

    toast('📍','Location Changed',`Now viewing wireframe of: ${cfg.label}`,
        loc==='danger'?'danger':loc==='parking'||loc==='street'?'warning':'safe');
}

// ============ WIREFRAME MODE ============
function setWFMode(m,el){
    S.wfMode=m;
    document.querySelectorAll('.wf-mbtn').forEach(b=>b.classList.remove('on'));
    if(el) el.classList.add('on');
    const modeNames={bw:'BLACK & WHITE 4K',transparent:'X-RAY TRANSPARENT 4K',night:'NIGHT VISION 4K','3d':'3D WIREFRAME 4K',thermal:'THERMAL IMAGING 4K',neon:'NEON WIREFRAME 4K'};
    const hm=document.getElementById('hudMode');
    if(hm) hm.textContent=modeNames[m]||m;
}

// ============ SUBJECTS ============
function addSubject(){
    const canvas=document.getElementById('liveWF');
    if(!canvas) return;
    const w=canvas.width, h=canvas.height;
    S.subjects.push({
        x:w*.2+Math.random()*w*.6,
        y:h*.35+Math.random()*h*.25,
        vx:(Math.random()-.5)*.8,
        vy:(Math.random()-.5)*.4,
        id:Date.now()
    });
    toast('➕','Subject Added',`${S.subjects.length} subject(s) now in wireframe view`,'info');
}

function clearSubjects(){
    S.subjects=[];
    toast('🗑️','Cleared','All subjects removed from view','info');
}

// ============ DANGER / SAFE ============
function simDanger(){
    S.isDanger=true;
    setStatusChip(true);

    // Show danger modal
    const mSMS=document.getElementById('mSMSList');
    const smsC=S.contacts.filter(c=>S.smsEnabled[c.id]);
    if(mSMS){
        mSMS.innerHTML=smsC.map(c=>`
            <div style="display:flex;align-items:center;gap:7px;padding:4px 0;font-size:.76rem;">
                <span>${c.emoji}</span>
                <span>${c.name} — ${c.phone}</span>
                <span style="margin-left:auto;font-size:.68rem;" id="st-${c.id}">⏳</span>
            </div>
        `).join('');
    }
    document.getElementById('dModal').classList.add('show');

    // Show danger overlay on wireframe
    const ov=document.getElementById('wfDangerOverlay');
    if(ov) ov.classList.add('show');

    // Send auto SMS
    sendAutoSMS('Entered DANGER ZONE');

    // Update contact statuses
    smsC.forEach((c,i)=>{
        setTimeout(()=>{
            const el=document.getElementById(`st-${c.id}`);
            if(el) el.textContent='✅ Sent';
        },(i+1)*700);
    });
}

function simSafe(){
    S.isDanger=false;
    setStatusChip(false);
    const ov=document.getElementById('wfDangerOverlay');
    if(ov) ov.classList.remove('show');
    closeModal('dModal');
    toast('✅','Safe Zone','You are now in a safe zone','safe');
}

function setStatusChip(danger){
    const chip=document.getElementById('statusChip');
    const txt=document.getElementById('statusTxt');
    const dot=chip?.querySelector('.sdot');
    if(danger){
        chip.className='status-chip chip-danger';
        txt.textContent='DANGER!';
        if(dot) dot.style.background='var(--d)';
    } else {
        chip.className='status-chip chip-safe';
        txt.textContent='SAFE';
        if(dot) dot.style.background='var(--s)';
    }
}

// ============ FOLLOWER ============
function simFollower(){
    S.isFollower=true;
    document.getElementById('follAlert').style.display='block';
    setStatusChip(true);
    sendAutoSMS('FOLLOWER DETECTED behind you!');
    toast('⚠️','Follower Detected','Someone is following your route! SMS sent to contacts.','danger');
}

function resetFollower(){
    S.isFollower=false;
    document.getElementById('follAlert').style.display='none';
    if(!S.isDanger) setStatusChip(false);
    toast('✅','Follower Cleared','Follower alert dismissed','safe');
}

// ============ AUTO SMS ============
function sendAutoSMS(reason){
    const smsC=S.contacts.filter(c=>S.smsEnabled[c.id]);
    const now=new Date().toLocaleTimeString();
    smsC.forEach((c,i)=>{
        setTimeout(()=>{
            addSMSLog(`✅ AUTO SMS → ${c.name} (${c.phone}) — ${reason}`,'sent');
            toast('📱','SMS Sent',`Emergency message sent to ${c.name} (${c.rel})`,'warning');
        },i*500);
    });
    S.notifs.unshift({id:Date.now(),title:'📤 Auto SMS Sent',desc:`Emergency SMS to ${smsC.length} contact(s): ${reason}`,time:'Just now',type:'danger',unread:true});
    renderNotifs();
}

function addSMSLog(msg,type){
    const log=document.getElementById('smsLog');
    if(!log) return;
    const d=document.createElement('div');
    d.className='sms-li';
    d.innerHTML=`<span>${type==='sent'?'✅':'⏳'}</span><span style="color:${type==='sent'?'var(--s)':'var(--w)'};">${msg}</span>`;
    log.prepend(d);
}

function testSMSAll(){
    const smsC=S.contacts.filter(c=>S.smsEnabled[c.id]);
    smsC.forEach((c,i)=>{
        setTimeout(()=>{
            toast('📤','Test SMS',`Message sent to ${c.name}`, 'safe');
            addSMSLog(`✅ Test SMS → ${c.name} (${c.phone})`,'sent');
        },i*600);
    });
}

function toggleSMS(id,el){
    S.smsEnabled[id]=!S.smsEnabled[id];
    el.classList.toggle('on');
    el.textContent=S.smsEnabled[id]?'✓':'';
}

// ============ SOS ============
function doSOS(){
    S.isDanger=true;
    setStatusChip(true);
    document.getElementById('mTit').textContent='🆘 SOS ACTIVATED!';
    document.getElementById('mDesc').textContent='SOS triggered! Emergency messages being sent to ALL contacts immediately.';
    document.getElementById('mIco').textContent='🆘';
    const mSMS=document.getElementById('mSMSList');
    if(mSMS){
        mSMS.innerHTML=S.contacts.map(c=>`
            <div style="display:flex;align-items:center;gap:7px;padding:4px 0;font-size:.76rem;">
                <span>${c.emoji}</span><span>${c.name} — ${c.phone}</span>
                <span style="margin-left:auto;font-size:.68rem;" id="ss-${c.id}">⏳</span>
            </div>
        `).join('');
    }
    document.getElementById('dModal').classList.add('show');
    sendAutoSMS('🆘 SOS PRESSED — EMERGENCY!');
    S.contacts.forEach((c,i)=>{
        setTimeout(()=>{
            const el=document.getElementById(`ss-${c.id}`);
            if(el) el.textContent='✅ SENT';
        },(i+1)*500);
    });
}

// ============ CONTACTS ============
function addContact(){
    const name=document.getElementById('cName').value;
    const phone=document.getElementById('cPhone').value;
    const rel=document.getElementById('cRel').value;
    const prio=document.getElementById('cPrio').value;
    const sms=document.getElementById('cSMS').value;
    if(!name||!phone){toast('⚠️','Error','Fill in name and phone','warning');return;}
    const emojis={mother:'👩',father:'👨',spouse:'💑',sibling:'👫',friend:'🤝',guardian:'👮',other:'👤'};
    const colors=['#ff6b9d','#4fc3f7','#81c784','#ffb74d','#ce93d8','#ff7043','#26c6da'];
    const c={id:Date.now(),name,phone,rel,prio,sms,emoji:emojis[rel]||'👤',color:colors[Math.floor(Math.random()*colors.length)]};
    S.contacts.push(c);
    S.smsEnabled[c.id]=sms==='yes';
    document.getElementById('cName').value='';
    document.getElementById('cPhone').value='';
    renderContacts();renderSMSQuick();renderSMSRecs();
    toast('✅','Contact Added',`${name} added as emergency contact`,'safe');
}

function removeContact(id){
    S.contacts=S.contacts.filter(c=>c.id!==id);
    delete S.smsEnabled[id];
    renderContacts();renderSMSQuick();renderSMSRecs();
}

// ============ ZONES ============
let zD=false,zS={x:0,y:0};

function initZoneCanvas(){
    const c=document.getElementById('zoneC');
    if(!c) return;
    const p=c.parentElement;
    c.width=p.clientWidth; c.height=p.clientHeight;
    drawZoneFloor(c);
    c.onmousedown=e=>{const r=c.getBoundingClientRect();zS={x:e.clientX-r.left,y:e.clientY-r.top};zD=true;};
    c.onmousemove=e=>{
        if(!zD) return;
        const r=c.getBoundingClientRect();
        const ex=e.clientX-r.left,ey=e.clientY-r.top;
        drawZoneFloor(c);
        const ctx=c.getContext('2d');
        const cols={restricted:'255,23,68',safe:'0,230,118',monitor:'255,145,0'};
        const lc=cols[document.getElementById('zType').value]||cols.restricted;
        ctx.fillStyle=`rgba(${lc},0.1)`;ctx.strokeStyle=`rgba(${lc},0.5)`;ctx.lineWidth=2;
        if(S.zTool==='rect'){ctx.fillRect(zS.x,zS.y,ex-zS.x,ey-zS.y);ctx.strokeRect(zS.x,zS.y,ex-zS.x,ey-zS.y);}
        else{const rad=Math.sqrt((ex-zS.x)**2+(ey-zS.y)**2);ctx.beginPath();ctx.arc(zS.x,zS.y,rad,0,Math.PI*2);ctx.fill();ctx.stroke();}
    };
    c.onmouseup=()=>{zD=false;};
}

function drawZoneFloor(c){
    const ctx=c.getContext('2d');const w=c.width,h=c.height;
    ctx.clearRect(0,0,w,h);ctx.fillStyle='#04040c';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='rgba(255,255,255,0.03)';ctx.lineWidth=1;
    for(let x=0;x<w;x+=20){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
    for(let y=0;y<h;y+=20){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    ctx.strokeStyle='rgba(41,121,255,0.35)';ctx.lineWidth=2;
    ctx.strokeRect(w*.06,h*.06,w*.88,h*.88);
    ctx.strokeStyle='rgba(41,121,255,0.15)';ctx.lineWidth=1;
    [[w*.06,h*.06,w*.44,h*.44],[w*.5,h*.06,w*.44,h*.44],[w*.06,h*.5,w*.3,h*.44],[w*.42,h*.5,w*.52,h*.44]].forEach(r=>{
        ctx.fillStyle='rgba(41,121,255,0.02)';ctx.fillRect(r[0],r[1],r[2],r[3]);ctx.strokeRect(r[0],r[1],r[2],r[3]);
    });
    ctx.fillStyle='rgba(41,121,255,0.25)';ctx.font='10px Inter';
    [['Living',w*.15,h*.3],['Kitchen',w*.62,h*.3],['Bedroom',w*.14,h*.73],['Office',w*.58,h*.73]].forEach(l=>ctx.fillText(l[0],l[1],l[2]));
}

function setZT(t,el){S.zTool=t;document.querySelectorAll('.wf-mbtn').forEach(b=>b.classList.remove('on'));el.classList.add('on');}
function clearZone(){const c=document.getElementById('zoneC');if(c) drawZoneFloor(c);}
function toggleZone(id){const z=S.zones.find(z=>z.id===id);if(z) z.active=!z.active;renderZones();}

function saveZone(){
    const name=document.getElementById('zName').value;
    const type=document.getElementById('zType').value;
    const sms=document.getElementById('zSMS').value;
    if(!name){toast('⚠️','Error','Enter a zone name','warning');return;}
    const cols={restricted:'#ff1744',safe:'#00e676',monitor:'#ff9100'};
    S.zones.push({id:Date.now(),name,type,sms,active:true,color:cols[type]});
    document.getElementById('zName').value='';
    renderZones();
    toast('✅','Zone Saved',`"${name}" zone created with SMS: ${sms}`,'safe');
}

// ============ RADAR ============
let rAngle=0;
function startRadar(){
    const c=document.getElementById('radarC');
    if(!c) return;
    const ctx=c.getContext('2d');
    function draw(){
        const sz=240,cx=120,cy=120,r=108;
        ctx.clearRect(0,0,sz,sz);
        const bg=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
        bg.addColorStop(0,'rgba(0,25,10,0.95)');bg.addColorStop(1,'rgba(0,8,3,0.95)');
        ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle=bg;ctx.fill();
        for(let i=1;i<=4;i++){ctx.beginPath();ctx.arc(cx,cy,r/4*i,0,Math.PI*2);ctx.strokeStyle='rgba(0,255,0,0.1)';ctx.lineWidth=1;ctx.stroke();}
        ctx.strokeStyle='rgba(0,255,0,0.07)';
        ctx.beginPath();ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();
        ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.stroke();
        rAngle+=0.022;
        ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,rAngle-.55,rAngle);ctx.closePath();
        const sw=ctx.createRadialGradient(cx,cy,0,cx,cy,r);
        sw.addColorStop(0,'rgba(0,255,80,0.22)');sw.addColorStop(1,'rgba(0,255,80,0.02)');
        ctx.fillStyle=sw;ctx.fill();
        ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(rAngle)*r,cy+Math.sin(rAngle)*r);
        ctx.strokeStyle='rgba(0,255,80,0.65)';ctx.lineWidth=2;ctx.stroke();
        [[.32,-.24,'#ff1744'],[-.48,.38,'#ff9100'],[.12,.6,'#00e676'],[-.28,-.5,'#ff9100']].forEach(b=>{
            const ba=Math.atan2(b[1],b[0]);
            const diff=((rAngle-ba)%(Math.PI*2)+Math.PI*2)%(Math.PI*2);
            if(diff<1.7){
                const a=1-diff/1.7;
                const bx=cx+b[0]*r,by=cy+b[1]*r;
                ctx.beginPath();ctx.arc(bx,by,5,0,Math.PI*2);
                ctx.fillStyle=b[2]+(Math.round(a*255).toString(16).padStart(2,'0'));ctx.fill();
                ctx.beginPath();ctx.arc(bx,by,10,0,Math.PI*2);ctx.fillStyle=b[2]+'33';ctx.fill();
            }
        });
        ctx.beginPath();ctx.arc(cx,cy,5,0,Math.PI*2);ctx.fillStyle='#2979ff';ctx.fill();
        ctx.beginPath();ctx.arc(cx,cy,11,0,Math.PI*2);ctx.fillStyle='rgba(41,121,255,0.22)';ctx.fill();
        if(S.tab==='dashboard') S.animIds.radar=requestAnimationFrame(draw);
    }
    draw();
}

// ============ MAP ============
function startMap(){
    const c=document.getElementById('mapC');
    if(!c) return;
    const p=c.parentElement;
    c.width=p.clientWidth;c.height=p.clientHeight;
    const ctx=c.getContext('2d');
    function draw(){
        const w=c.width,h=c.height,t=Date.now()/1000;
        ctx.clearRect(0,0,w,h);ctx.fillStyle='#04040e';ctx.fillRect(0,0,w,h);
        ctx.strokeStyle='rgba(41,121,255,0.05)';ctx.lineWidth=1;
        const gs=32*S.mapZoom;
        for(let x=0;x<w;x+=gs){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
        for(let y=0;y<h;y+=gs){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
        ctx.strokeStyle='rgba(255,255,255,0.06)';ctx.lineWidth=9*S.mapZoom;
        [[0,h*.32,w,h*.32],[0,h*.52,w,h*.52],[w*.27,0,w*.27,h],[w*.62,0,w*.62,h]].forEach(r=>{ctx.beginPath();ctx.moveTo(r[0],r[1]);ctx.lineTo(r[2],r[3]);ctx.stroke();});
        ctx.fillStyle='rgba(255,255,255,0.02)';ctx.strokeStyle='rgba(255,255,255,0.05)';ctx.lineWidth=1;
        [[w*.04,h*.05,w*.18,w*.22],[w*.3,h*.04,w*.16,w*.2],[w*.56,h*.05,w*.18,w*.2],[w*.8,h*.07,w*.15,w*.16],[w*.04,h*.38,w*.16,w*.12],[w*.7,h*.38,w*.16,w*.1],[w*.04,h*.6,w*.13,w*.1],[w*.68,h*.6,w*.18,w*.1]].forEach(b=>{ctx.fillRect(b[0],b[1],b[2],b[3]);ctx.strokeRect(b[0],b[1],b[2],b[3]);});
        ctx.fillStyle='rgba(255,145,0,0.07)';ctx.strokeStyle='rgba(255,145,0,0.22)';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(w*.66,h*.23,52*S.mapZoom,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle='rgba(0,230,118,0.07)';ctx.strokeStyle='rgba(0,230,118,0.22)';
        ctx.beginPath();ctx.arc(w*.18,h*.7,58*S.mapZoom,0,Math.PI*2);ctx.fill();ctx.stroke();
        [{x:w*.62,y:h*.22,c:'#ff1744'},{x:w*.38,y:h*.46,c:'#ff9100'},{x:w*.82,y:h*.64,c:'#00e676'}].forEach(th=>{
            const pr=14+Math.sin(t*3)*4;
            ctx.beginPath();ctx.arc(th.x,th.y,pr*S.mapZoom,0,Math.PI*2);ctx.fillStyle=th.c+'20';ctx.fill();
            ctx.beginPath();ctx.arc(th.x,th.y,4.5*S.mapZoom,0,Math.PI*2);ctx.fillStyle=th.c;ctx.fill();
        });
        if(S.isFollower){
            const fx=w*.46+Math.sin(t*.5)*14,fy=h*.5+Math.cos(t*.3)*10;
            ctx.beginPath();ctx.arc(fx,fy,9*S.mapZoom,0,Math.PI*2);ctx.fillStyle='rgba(213,0,249,0.18)';ctx.fill();
            ctx.beginPath();ctx.arc(fx,fy,4.5*S.mapZoom,0,Math.PI*2);ctx.fillStyle='#d500f9';ctx.fill();
        }
        const ux=w*.5,uy=h*.47;
        const up=17+Math.sin(t*2)*6;
        ctx.beginPath();ctx.arc(ux,uy,up*S.mapZoom,0,Math.PI*2);ctx.fillStyle='rgba(41,121,255,0.08)';ctx.fill();
        ctx.beginPath();ctx.arc(ux,uy,8*S.mapZoom,0,Math.PI*2);ctx.fillStyle='rgba(41,121,255,0.28)';ctx.fill();
        ctx.beginPath();ctx.arc(ux,uy,4.5*S.mapZoom,0,Math.PI*2);ctx.fillStyle='#2979ff';ctx.fill();
        if(S.tab==='map') S.animIds.map=requestAnimationFrame(draw);
    }
    draw();
}

function mZ(d){S.mapZoom=Math.max(.5,Math.min(3,S.mapZoom+d*.3));}
function mC(){S.mapZoom=1;}
function setMV(v,el){S.mapView=v;document.querySelectorAll('.mbtn').forEach(b=>b.classList.remove('on'));el.classList.add('on');}

// ============ ESCAPE MAP ============
function startEsc(){
    const c=document.getElementById('escC');
    if(!c) return;
    const p=c.parentElement;
    c.width=p.clientWidth;c.height=p.clientHeight;
    const ctx=c.getContext('2d');
    function draw(){
        const w=c.width,h=c.height,t=Date.now()/1000;
        ctx.clearRect(0,0,w,h);ctx.fillStyle='#030310';ctx.fillRect(0,0,w,h);
        ctx.strokeStyle='rgba(0,230,118,0.05)';ctx.lineWidth=1;
        for(let x=0;x<w;x+=26){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h-160);ctx.stroke();}
        for(let y=0;y<h-160;y+=26){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
        ctx.strokeStyle='rgba(255,255,255,0.05)';ctx.lineWidth=12;
        [[0,h*.28,w,h*.28],[0,h*.46,w,h*.46],[w*.5,0,w*.5,h-160],[w*.22,0,w*.22,h-160]].forEach(r=>{ctx.beginPath();ctx.moveTo(r[0],r[1]);ctx.lineTo(r[2],r[3]);ctx.stroke();});
        ctx.fillStyle='rgba(255,23,68,0.07)';ctx.strokeStyle='rgba(255,23,68,0.25)';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(w*.55,h*.3,60+Math.sin(t*2)*5,0,Math.PI*2);ctx.fill();ctx.stroke();
        ctx.fillStyle='rgba(255,23,68,0.5)';ctx.font='bold 10px monospace';ctx.fillText('⚠ DANGER',w*.47,h*.28);
        const routes=[
            {pts:[[w*.5,h*.35],[w*.44,h*.4],[w*.27,h*.43],[w*.11,h*.46],[w*.03,h*.5]],c:'#00e676',dash:[]},
            {pts:[[w*.5,h*.35],[w*.56,h*.42],[w*.62,h*.5],[w*.76,h*.55],[w*.9,h*.6]],c:'#ffeb3b',dash:[7,4]},
            {pts:[[w*.5,h*.35],[w*.48,h*.25],[w*.38,h*.13],[w*.22,h*.09],[w*.07,h*.05]],c:'#00bcd4',dash:[3,6]},
        ];
        routes.forEach((route,ri)=>{
            const sel=ri===S.selectedRoute;
            ctx.strokeStyle=route.c;ctx.lineWidth=sel?4:1.5;ctx.globalAlpha=sel?1:.35;ctx.setLineDash(route.dash);
            ctx.beginPath();route.pts.forEach((p,i)=>i===0?ctx.moveTo(p[0],p[1]):ctx.lineTo(p[0],p[1]));ctx.stroke();
            ctx.setLineDash([]);
            if(sel){
                const pr2=((t*.28)%1),idx=Math.floor(pr2*(route.pts.length-1)),ni=Math.min(idx+1,route.pts.length-1);
                const tf2=(pr2*(route.pts.length-1))-idx;
                const dx=route.pts[idx][0]+(route.pts[ni][0]-route.pts[idx][0])*tf2;
                const dy=route.pts[idx][1]+(route.pts[ni][1]-route.pts[idx][1])*tf2;
                ctx.beginPath();ctx.arc(dx,dy,6,0,Math.PI*2);ctx.fillStyle=route.c;ctx.fill();
                ctx.beginPath();ctx.arc(dx,dy,12,0,Math.PI*2);ctx.fillStyle=route.c+'55';ctx.fill();
            }
            const ep=route.pts[route.pts.length-1];
            ctx.beginPath();ctx.arc(ep[0],ep[1],7,0,Math.PI*2);ctx.fillStyle=route.c;ctx.fill();
            ctx.globalAlpha=1;
        });
        const ux=w*.5,uy=h*.35,ds=11+Math.sin(t*3)*3;
        ctx.strokeStyle='rgba(41,121,255,0.8)';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(ux,uy-ds);ctx.lineTo(ux+ds,uy);ctx.lineTo(ux,uy+ds);ctx.lineTo(ux-ds,uy);ctx.closePath();ctx.stroke();
        ctx.fillStyle='rgba(41,121,255,0.15)';ctx.fill();
        ctx.beginPath();ctx.moveTo(ux,uy-ds*.5);ctx.lineTo(ux+ds*.5,uy);ctx.lineTo(ux,uy+ds*.5);ctx.lineTo(ux-ds*.5,uy);ctx.closePath();ctx.fillStyle='#2979ff';ctx.fill();
        if(S.tab==='escape') S.animIds.esc=requestAnimationFrame(draw);
    }
    draw();
}

function selR(i,el){S.selectedRoute=i;document.querySelectorAll('.route-o').forEach(o=>{o.style.borderColor='var(--border)';o.style.background='var(--glass)';});el.style.borderColor='rgba(0,230,118,0.4)';el.style.background='rgba(0,230,118,0.08)';}
function startNav(){toast('🧭','Navigation Started','Follow the highlighted escape route','safe');}

// ============ FOLLOWER MAP ============
function startFollMap(){
    const c=document.getElementById('follC');
    if(!c) return;
    const p=c.parentElement;
    c.width=p.clientWidth;c.height=p.clientHeight;
    const ctx=c.getContext('2d');
    function draw(){
        const w=c.width,h=c.height,t=Date.now()/1000;
        ctx.clearRect(0,0,w,h);ctx.fillStyle='#04040e';ctx.fillRect(0,0,w,h);
        ctx.strokeStyle='rgba(41,121,255,0.04)';ctx.lineWidth=1;
        for(let x=0;x<w;x+=30){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
        for(let y=0;y<h;y+=30){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
        ctx.strokeStyle='rgba(255,255,255,0.04)';ctx.lineWidth=10;
        [[0,h*.5,w,h*.5],[w*.3,0,w*.3,h],[w*.7,0,w*.7,h]].forEach(r=>{ctx.beginPath();ctx.moveTo(r[0],r[1]);ctx.lineTo(r[2],r[3]);ctx.stroke();});
        const up2=[];
        for(let i=0;i<22;i++){const tt=i/22;up2.push({x:w*.12+tt*w*.76+Math.sin(tt*4)*16,y:h*.32+Math.sin(tt*2.5)*h*.14});}
        ctx.strokeStyle='rgba(41,121,255,0.22)';ctx.lineWidth=2;ctx.setLineDash([5,5]);
        ctx.beginPath();up2.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();ctx.setLineDash([]);
        const ui=Math.min(Math.floor(((t*.08)%1)*up2.length),up2.length-1),upos=up2[ui];
        ctx.beginPath();ctx.arc(upos.x,upos.y,8,0,Math.PI*2);ctx.fillStyle='#2979ff';ctx.fill();
        ctx.fillStyle='#2979ff';ctx.font='9px monospace';ctx.fillText('YOU',upos.x-10,upos.y-18);
        if(S.isFollower){
            const fi=Math.max(0,ui-4),fpos=up2[fi],foff={x:fpos.x+26,y:fpos.y+20};
            ctx.strokeStyle='rgba(213,0,249,0.2)';ctx.lineWidth=1.5;ctx.setLineDash([4,6]);
            ctx.beginPath();for(let i2=0;i2<=fi;i2++){const o={x:up2[i2].x+26,y:up2[i2].y+20};i2===0?ctx.moveTo(o.x,o.y):ctx.lineTo(o.x,o.y);}ctx.stroke();ctx.setLineDash([]);
            ctx.beginPath();ctx.arc(foff.x,foff.y,7,0,Math.PI*2);ctx.fillStyle='#d500f9';ctx.fill();
            ctx.beginPath();ctx.arc(foff.x,foff.y,18+Math.sin(t*5)*4,0,Math.PI*2);ctx.strokeStyle=`rgba(255,23,68,${.3+Math.sin(t*4)*.15})`;ctx.lineWidth=2;ctx.stroke();
            ctx.strokeStyle='rgba(255,23,68,0.22)';ctx.lineWidth=1;ctx.setLineDash([5,5]);
            ctx.beginPath();ctx.moveTo(upos.x,upos.y);ctx.lineTo(foff.x,foff.y);ctx.stroke();ctx.setLineDash([]);
            ctx.fillStyle='#d500f9';ctx.font='9px monospace';ctx.fillText('FOLLOWER',foff.x-28,foff.y-16);
        }
        if(S.tab==='follower') S.animIds.foll=requestAnimationFrame(draw);
    }
    draw();
}

// ============ PAYMENT ============
function selPlan(p,el){S.selectedPlan=p;document.querySelectorAll('.plan-card').forEach(c=>c.classList.remove('sel'));el.classList.add('sel');}
function openPay(plan){
    S.selectedPlan=plan;
    const prices={pro:'$9.99',elite:'$24.99'};
    document.getElementById('payTitle').textContent=`Subscribe to ${plan.charAt(0).toUpperCase()+plan.slice(1)}`;
    document.getElementById('payAmt').textContent=prices[plan]||'$9.99';
    const pf=document.getElementById('payForm');pf.style.display='block';pf.scrollIntoView({behavior:'smooth'});
}
function fmtCard(el){let v=el.value.replace(/\D/g,'').substring(0,16);el.value=v.replace(/(.{4})/g,'$1 ').trim();}
function fmtExp(el){let v=el.value.replace(/\D/g,'');if(v.length>=2) v=v.substring(0,2)+' / '+v.substring(2,4);el.value=v;}
function procPay(){
    const n=document.getElementById('pName').value,cd=document.getElementById('pCard').value,exp=document.getElementById('pExp').value,cvv=document.getElementById('pCVV').value,em=document.getElementById('pEmail').value;
    if(!n||!cd||!exp||!cvv||!em){toast('⚠️','Incomplete','Fill in all payment fields','warning');return;}
    const btn=document.getElementById('payBtn');btn.textContent='⏳ Processing...';btn.disabled=true;btn.style.opacity='.7';
    setTimeout(()=>{
        btn.innerHTML='🔒 Pay <span id="payAmt">'+document.getElementById('payAmt').textContent+'</span> Now';
        btn.disabled=false;btn.style.opacity='1';
        document.getElementById('paySucc').textContent=`Welcome to ${S.selectedPlan}! 4K Wireframe at ALL locations is now active.`;
        document.getElementById('payModal').classList.add('show');
        toast('🎉','Payment Successful',`You are now on the ${S.selectedPlan} plan!`,'safe');
    },2200);
}

// ============ RENDER ============
function renderAll(){renderThreats();renderZones();renderContacts();renderNotifs();renderIntrusions();renderSMSQuick();renderSMSRecs();}

function renderThreats(){
    const el=document.getElementById('threatList');
    if(!el) return;
    el.innerHTML=S.threats.map(t=>`
        <div class="ti t${t.type}">
            <div class="tic" style="background:${t.type==='high'?'rgba(255,23,68,.15)':t.type==='med'?'rgba(255,145,0,.15)':'rgba(0,230,118,.15)'};">${t.icon}</div>
            <div class="ti-info"><div class="ti-name">${t.name}</div><div class="ti-meta">${t.meta}</div></div>
            <div class="ti-right"><div class="ti-dist" style="color:${t.type==='high'?'var(--d)':t.type==='med'?'var(--w)':'var(--s)'}">${t.dist}</div><div class="ti-time">${t.time}</div></div>
        </div>
    `).join('');
}

function renderZones(){
    const el=document.getElementById('zoneList');
    if(!el) return;
    el.innerHTML=S.zones.map(z=>`
        <div class="zone-li">
            <div class="fac g8"><div class="zdot" style="background:${z.color}"></div><div><div class="fsm fw7">${z.name}</div><div class="fxss col-m">${z.type} · SMS:${z.sms}</div></div></div>
            <div class="tog ${z.active?'on':''}" onclick="toggleZone(${z.id})"></div>
        </div>
    `).join('');
}

function renderContacts(){
    const el=document.getElementById('contactList'),cnt=document.getElementById('cCount');
    if(cnt) cnt.textContent=S.contacts.length;
    if(!el) return;
    el.innerHTML=S.contacts.map(c=>`
        <div class="cc">
            <div class="cav" style="background:${c.color}22;color:${c.color};">${c.emoji}</div>
            <div class="ci"><div class="cn">${c.name}</div><div class="cs">${c.rel} · ${c.phone}</div>
            <div class="cprio" style="background:${c.prio==='high'?'rgba(255,23,68,.12)':c.prio==='medium'?'rgba(255,145,0,.12)':'rgba(0,230,118,.12)'};color:${c.prio==='high'?'var(--d)':c.prio==='medium'?'var(--w)':'var(--s)'};">
                ${c.prio.toUpperCase()} · SMS:${c.sms==='yes'?'✅':'❌'}</div></div>
            <div class="fac g8">
                <button class="btn bg2 bsm" onclick="addSMSLog('✅ Test → ${c.name}','sent');toast('📤','SMS Sent','Test sent to ${c.name}','safe')">📤</button>
                <button class="btn bg2 bsm" style="color:var(--d);" onclick="removeContact(${c.id})">✕</button>
            </div>
        </div>
    `).join('');
}

function renderNotifs(){
    const el=document.getElementById('nItems');
    if(!el) return;
    el.innerHTML=S.notifs.map(n=>`
        <div class="ni-item ${n.unread?'unread':''} ${n.type==='danger'?'danger':''}">
            <div class="ni-t">${n.time}</div>
            <div class="ni-title">${n.title}</div>
            <div class="ni-desc">${n.desc}</div>
        </div>
    `).join('');
    const u=S.notifs.filter(n=>n.unread).length;
    const nb=document.getElementById('nBadge');if(nb) nb.textContent=u;
}

function renderIntrusions(){
    const el=document.getElementById('intruList');
    if(!el) return;
    const items=[{zone:'Front Entrance',t:'2 min ago',s:'Active',i:'👤'},{zone:'Backyard',t:'15 min ago',s:'Cleared',i:'🐾'}];
    el.innerHTML=items.map(i=>`
        <div class="ti ${i.s==='Active'?'th':'tl'}">
            <div class="tic" style="background:${i.s==='Active'?'rgba(255,23,68,.15)':'rgba(0,230,118,.15)'};">${i.i}</div>
            <div class="ti-info"><div class="ti-name">${i.zone}</div><div class="ti-meta">Intrusion · SMS sent to contacts</div></div>
            <div class="ti-right"><div class="ti-dist" style="color:${i.s==='Active'?'var(--d)':'var(--s)'}">${i.s}</div><div class="ti-time">${i.t}</div></div>
        </div>
    `).join('');
}

function renderSMSQuick(){
    const el=document.getElementById('smsQuick');
    if(!el) return;
    el.innerHTML=S.contacts.filter(c=>c.sms==='yes').slice(0,4).map(c=>`
        <div class="sms-rec">
            <div class="sms-rl"><span>${c.emoji}</span><div><div class="fsm fw7">${c.name}</div><div class="fxss col-m">${c.phone}</div></div></div>
            <span class="cbadge cb-s">AUTO ✓</span>
        </div>
    `).join('');
}

function renderSMSRecs(){
    const el=document.getElementById('smsRecs');
    if(!el) return;
    el.innerHTML=S.contacts.map(c=>`
        <div class="sms-rec">
            <div class="sms-rl">
                <div class="sms-chk ${S.smsEnabled[c.id]?'on':''}" onclick="toggleSMS(${c.id},this)">${S.smsEnabled[c.id]?'✓':''}</div>
                <span>${c.emoji}</span>
                <div><div class="fsm fw7">${c.name}</div><div class="fxss col-m">${c.rel} · ${c.phone}</div></div>
            </div>
            <span class="fxss col-m">${c.prio}</span>
        </div>
    `).join('');
}

// ============ HELPERS ============
function updateThreats(){
    S.threats.forEach(t=>{
        const v=parseFloat(t.dist);
        const nv=Math.max(.1,v+(Math.random()-.5)*.12);
        t.dist=nv.toFixed(1)+'km';t.time=Math.round(nv*20+Math.random()*8)+' min';
        if(nv<.15&&t.type==='high'&&!S.isDanger) simDanger();
    });
    renderThreats();
}

function updateTime(){
    const ts=new Date().toTimeString().split(' ')[0];
    const el=document.getElementById('hudTime');if(el) el.textContent=ts;
}

function toast(icon,title,msg,type){
    const cols={danger:'rgba(255,23,68,.9)',safe:'rgba(0,160,75,.9)',warning:'rgba(190,95,0,.9)',info:'rgba(30,100,255,.9)'};
    const d=document.createElement('div');
    d.className='toast';d.style.background=cols[type]||cols.info;
    d.innerHTML=`<span class="toast-icon">${icon}</span><div class="toast-body"><div class="toast-title">${title}</div><div class="toast-msg">${msg}</div></div>`;
    document.getElementById('TC').appendChild(d);
    setTimeout(()=>{d.style.transition='all .35s';d.style.opacity='0';d.style.transform='translateX(55px)';setTimeout(()=>d.remove(),350);},3800);
}

function openNotif(){document.getElementById('nPanel').classList.add('show');}
function closeNotif(){document.getElementById('nPanel').classList.remove('show');}
function closeModal(id){document.getElementById(id).classList.remove('show');}
function goEscape(){closeModal('dModal');goTab('escape',document.querySelectorAll('.ni')[4]);}

// ============ TAB SWITCH ============
function goTab(id,el){
    document.querySelectorAll('.tab').forEach(t=>t.classList.remove('on'));
    document.querySelectorAll('.ni').forEach(n=>n.classList.remove('on'));
    const tab=document.getElementById('tab-'+id);
    if(tab) tab.classList.add('on');
    if(el) el.classList.add('on');
    S.tab=id;
    Object.values(S.animIds).forEach(a=>cancelAnimationFrame(a));
    S.animIds={};
    setTimeout(()=>{
        if(id==='live') startLiveWF();
        if(id==='dashboard') startRadar();
        if(id==='map') startMap();
        if(id==='escape') startEsc();
        if(id==='follower') startFollMap();
        if(id==='zones') initZoneCanvas();
    },80);
}

// ============ RESIZE ============
window.addEventListener('resize',()=>{
    Object.values(S.animIds).forEach(a=>cancelAnimationFrame(a));
    S.animIds={};
    setTimeout(()=>goTab(S.tab,null),100);
});

// ============ BOOT ============
init();