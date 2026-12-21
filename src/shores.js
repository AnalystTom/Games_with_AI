// Five more miniature landscapes. Each plan has its own shoreline, climate,
// season, sun position and lens. These are imagined places, not reconstructions.
const SHORES=[
 {
   name:'ember',title:'Ember Grove',shore:'Proto-Slavic',seed:4127642,season:2,bird:()=>lakeBird('stork'),birdScale:.929,
   pitch:.302,yaw:-.175,target:2.151,span:10.345,wide:16.68,dir:[-.79,1.027,.636],night:.324,dusk:.512,tint:[1.25,1.164,.985],baseGlow:.57,
   palette:[0x10273a,0x364965,0xbe8489,0xffc786],pace:-.325,
   soil:0x4e5829,flowers:[0xffecd5,0xebd0f6,0xffe792,0xa1baff,0xf34826,0xf9eedc],lily:[0xfffbda,0xffdc78,0xfefffe],lilySize:.81,
   fish:[0xda802b,0xae6331,0xd3a56a,0x859597,0x82955a],
   land:[[0,-.17,5.69,3.02,.551,.28],[1.13,-.733,2.25,2.022,1.045,.798],[-2.24,-.628,2.48,2.243,.942,.454],[-3.974,.351,1.396,1.79,.642,.2],[3.659,-.571,1.99,2.28,.814,.32],[-.97,1.326,1.87,1.27,.695,.621],[2.728,1.424,1.638,1.15,.474,.22],[-2.866,1.883,1.457,1.109,.383,.18],[.34,2.105,1.19,.833,.41,.08]],
   beds:[[-4.57,1.84,1.41,1.19,17,2],[-2.75,2.846,1.48,.72,23,3],[-.808,2.91,.914,.45,9,2],[3.268,2.583,1.48,.76,26,4],[5.21,.32,1.21,1.694,21,2],[-4.006,-2.066,1.97,.989,11,2],[1.523,-2.731,3.238,1.329,24,2]],
   at:[.941,2.315,.623],tip:'Tap the hall to launch flower wreaths',story:'A thatched timber hall stands under an old oak. Tap the hall or the fire to set candlelit wreaths adrift.',make:()=>emberGrove()
 },{
   name:'lotus',title:'Lotus Stepwell',shore:'Rajasthan, India',seed:7826658,season:1,bird:()=>lakeBird('swallow'),birdScale:.843,
   pitch:.399,yaw:.317,target:2.034,span:10.714,wide:16.93,dir:[.84,1.18,.541],night:.106,dusk:.374,baseGlow:0,tint:[.994,1.013,.948],pace:.594,
   palette:[0x063140,0x166474,0x87bfbb,0xffddac],
   rocks:[0xb69b77,0xb7986e,0x856a4d,0xba8354,0xaf7b52,0xb3916c],soil:0x7d7234,sand:0x9f7c57,density:11300,
   grass:[0x6b8a23,0x517129,0x678f41,0x5d7731],flowers:[0xff9023,0xffcc4a,0xd82051,0xd92e45,0xf78864],lily:[0xff4779,0xfc6193,0xff2e6c,0xff87a3],lilySize:1.25,
   land:[[0,-1.952,4.81,1.48,.893,.524],[-3.671,-.618,2.11,2.51,.827,.29],[3.5,-.452,2.028,2.83,.759,.362],[-3.339,.93,1.621,2.256,.548,.32],[3.516,1.256,1.578,2.043,.563,.294],[-4.686,1.179,1.225,1.301,.361,.08],[4.75,.836,1.155,1.276,.456,.08]],
   beds:[[-4.41,2.34,1.573,1.276,23,6],[-2.63,3.466,1.032,.683,12,4],[-1.226,2.888,.72,.696,9,3],[1.73,3.097,.888,.718,13,4],[3.522,3.316,1.123,.756,18,5],[4.843,2.01,1.267,1.285,24,6],[5.24,-1.20,.927,1.792,18,4],[-3.597,-2.621,1.361,1.1,20,4],[1.68,-3.461,2.521,.921,29,4]],
   at:[0,3.561,-1.336],tip:'Tap the pavilion to light the lamps',story:'The stepped sides of a baori lead down from carved sandstone pavilions. Tap a pavilion or a stair to light the oil lamps, one terrace at a time.',make:()=>stepwell()
 },{
   name:'helios',title:'The Laurel Temple',shore:'Ancient Greece',seed:982336,season:1,bird:()=>lakeBird('gull'),birdScale:.881,extraBirds:templeDoves,
   pitch:.313,yaw:.348,target:2.211,span:10.395,wide:16.77,dir:[.728,1.279,.571],night:.006,dusk:.02,baseGlow:.08,tint:[.849,.911,.969],pace:-.128,
   palette:[0x064865,0x168aa3,0x9fd3eb,0xeaffff],soil:0x8a8651,sand:0xc4b89e,rocks:[0xc3b797,0xbab5a4,0xcfc7b2,0xbeb294,0xa99d85,0xa8a898],
   flowers:[0xff2d2b,0xe6342a,0xffb232,0xfffcee,0xfff9d7],lily:[0xfffadb,0xf9d584],lilySize:.77,
   fish:[0xf2c373,0x456978,0x6aa2ad,0xa59b74,0xc6e3db],
   land:[[-1.481,-.32,4.136,3.424,1.185,.521],[-1.122,-.667,2.802,2.787,1.682,.807],[-3.82,-.881,1.719,2.646,1.33,.407],[-3.47,1.411,1.936,1.55,.704,.21],[.18,2.32,1.837,1.219,.686,.19],[1.49,.568,1.59,1.878,.745,.314],[2.819,-1.072,2.629,1.836,.827,.418],[4.511,-.317,1.546,1.981,1.13,.25],[3.969,1.082,1.74,1.453,.558,.19]],
   beds:[[-4.316,2.382,1.113,1.17,14,1],[-2.026,2.99,.984,.772,11,1],[1.97,2.851,.904,.827,8,1],[4.803,2.074,1.411,.8,14,2],[5.337,-1.674,1.216,1.05,11,1],[-3.402,-2.843,2.032,.801,14,2]],
   at:[-1.188,3.711,.346],tip:'Tap the temple to release the doves',story:'Fluted columns look out over a cove of pale limestone. Tap the Doric temple to hear a lyre and watch white doves rise over the olive tree.',make:()=>aegean()
 },{
   name:'rivers',title:'Four Rivers',shore:'Persia',seed:373428,season:0,bird:()=>lakeBird('swallow'),birdScale:.774,
   pitch:.337,yaw:-.201,target:2.394,span:10.75,wide:16.979,dir:[.895,1.227,.283],night:.549,dusk:.277,baseGlow:.496,tint:[1.056,1.099,1.132],pace:-.139,
   palette:[0x101832,0x313f73,0x8577ad,0xf7cfeb],soil:0x385340,sand:0x6c7258,rocks:[0x857e77,0x667575,0x7f7b6d,0x9c9b87],
   flowers:[0xf0a8fc,0xffb0b2,0xffdf90,0xfe6876,0xfffecf],lily:[0xffb1be,0xfff7ff,0xe7c3ff],lilySize:.96,
   land:[[0,-.476,5.612,3,.701,.533],[-.222,-1.112,2.892,2.142,1.079,.796],[-3.126,-.646,2.052,2.628,.949,.584],[3.007,-.706,2.383,2.536,.989,.471],[-2.215,1.132,2.084,1.586,.717,.554],[2.206,1.187,2.306,1.519,.779,.532],[-4.392,.576,1.22,1.369,.411,.07],[4.584,.374,1.126,1.529,.458,.15]],
   beds:[[-4.824,1.909,1.146,1.046,21,4],[-3.638,2.531,1.247,.953,21,4],[-1.767,2.814,1.104,.719,18,3],[1.982,2.738,1.087,.793,17,4],[3.891,2.51,1.55,.934,21,3],[5.364,1.048,1.354,1.664,21,4],[-4.337,-2.234,1.173,1.146,17,2],[1.764,-3.112,2.054,1.055,32,4]],
   at:[0,3.246,.036],tip:'Tap the blue arch to raise the fountains',story:'Four channels divide a rose garden beneath a tiled dome. Tap the arch or the pool to send fountains of silver water over the garden.',make:()=>fourRivers()
 },{
   name:'barque',title:'The Sun Barque',shore:'Ancient Egypt',seed:164407,season:1,bird:()=>lakeBird('ibis'),birdScale:.852,
   pitch:.299,yaw:-.209,target:1.986,span:10.375,wide:17.022,dir:[.926,.984,.628],night:.087,dusk:.712,baseGlow:.241,tint:[1.052,1.073,1.091],pace:1.325,
   palette:[0x193744,0x545e6b,0xe67556,0xffbc68],soil:0x9f844c,sand:0xc1995d,rocks:[0x9e7548,0xbe935b,0xd6b07d,0xbc8a5b,0x967451],density:4180,
   grass:[0xa39841,0x81862c,0x6b7337,0x799132],flowers:[0xf9c04a,0xfca16c,0xfff2de],lily:[0x887aff,0x827fff,0xb3b7ff,0x889aeb],lilySize:1.023,
   fish:[0xd7a55a,0x648895,0xc0844e,0xd1a981],
   land:[[.238,-1.011,5.064,2.495,.7,.673],[.743,-.707,3.141,2.24,.865,.69],[-3.726,-.734,1.884,2.075,.826,.507],[-4.314,.721,1.368,1.146,.374,.141],[3.876,-.404,1.789,2.14,.819,.46],[3.593,1.112,1.682,1.196,.478,.221],[-1.782,.965,1.593,.976,.389,.173]],
   beds:[[-5.046,1.71,1.268,.761,22,4],[-2.664,1.944,1.354,.616,19,3],[2.861,2.137,.95,.684,17,3],[4.356,2.285,1.495,.745,26,6],[5.522,-.139,.994,1.804,19,4],[-3.056,-2.915,1.783,.989,23,4],[1.992,-3.306,2.936,.969,31,4]],
   at:[.751,3.28,.113],tip:'Tap the sail to cross the river',story:'A linen sail catches the evening breeze below twin pylons and a gilded obelisk. Tap the boat or the temple to sail across the Nile. Tap again for the return.',make:()=>sunBarque()
 }
];
let PLANS=SHORES;
