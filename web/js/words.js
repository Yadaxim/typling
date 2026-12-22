// Common, kid-safe English words. Lessons pick from these; nothing here is fetched from anywhere.
export const WORDS = `
ad add ads all alas ask as fad fall falls fads lad lads lass salad salads flask flasks dad dads sad is if did
life side like skill idea ideal field file fill desk less sell else fed led self sled leaf lead deal seal sail
said slide slid kid kids kiss silk lake leak fake fail dial aisle alike easel fleas lease false safe sale eel
eels feel feels feed feeds seed seeds see sea seas lie lies lied disk dish are air ear far car red rid ride
rule rules sure use used user fur full dull dust our real read rear fire sir raise rail idle surf dark dear
drill fair fairs fear fires freak fresh fried fuel furl jail jar kale large liar rake rakes risk risks rude
ruler safari skull slur square usual area ideas fluid raider leader reader dealer dread in it at an ant and
end tin tan ten net nut run sun fun rent turn unit until under train rain drain sand land hand stand stain
strain state taste test tent trust true trunk tune turtle aunt dinner sister letter little kettle kitten
rabbit island listen silent student rattle nest nests trail trails treat treats street tree trees start starts
star stars stare stair stairs sleet steel feet fleet sweet later latter lantern literal tadpole tunnel funnel
natural retail detail detain entail fantail instant distant isle tiles tales tails salt salute lentil lentils
he the then than that this these those there their her his him has had hat hot hog hen half health heart earth
other another mother father brother thing think three through thought though tooth teeth north south southern
house horse shore shirt short shoot shoes shadow fish shell shelf flash of on or so to do go no not note nose
one once only out old road door floor food foot fool tool tools roof root hoot hood look book took cook soon
noon spoon stone store story storm sound round found ground around outside inside hollow follow toast toad
roast oats oat got get good great green grass grin big dig bag bug hug rug egg eggs leg legs dog dogs frog fog
log logs long song sing ring king finger ginger tiger sugar rough tough laugh light night right fight sight
straight eight daughter flight high sigh guest guess forget forest garden golden gentle giant gold going gone
along young yes yet you your year years eye eyes yell yellow day days say says stay stray tray play they key
keys sky fly dry try shy silky sunny funny rainy dusty rusty lady ready steady study tidy thirsty hungry
greedy sturdy yogurt youth can cat cats cold could count cloud clouds clear clean close colour color corner
cost coat coast coach call cell ceiling circle city cute cut crash creature crisis critter crust crunch chest
chair chain change chance chase cheer cherry chicken chin choice choose church each reach teach such rich
lunch touch catch match much ice nice rice dice mice face race place since science dance fence attic music
magic me my make made mad mail main man many mark market math may meal mean meat men met milk mind mine miss
mist mold moon more morning most moth mouse mouth move mud muddy must name same some time game games come home
room mushroom team cream dream steam stream arm farm form from harm warm swim summer hammer human acorn acorns
minute moment mountain comic we was way were well went west wet what wheel when where which while whisker
white who why wide wild will win wind window wing winter wish with wolf wonder wood wool word work world worm
would write wrong wow new now how cow owl own down town brown crown grow know show slow snow throw low pillow
willow swing twin twist two away always tomorrow paw paws pack page paint pair pan paper park part party pass
past patch path pay pea peach pear pen people pet petal pick picnic picture pie piece pig pile pine pink pipe
plain plan planet plant plate please plenty plop plum pocket pod point pole pond pony pool poor pop porch post
pot pour present press pretty print prize proud puddle puff pull pump pup pupil purple push put puzzle up cup
cap map nap tap top stop shop drop hop hip lip ship sleep sheep deep keep help jump step stump lamp camp damp
apple happy puppy supper open spider spot spring spruce sparkle special speed spell spend spin splash squirrel
be bad ball band bank bark barn base basket bat bath beach beak bean bear beard beat beaver bed bee beetle
before begin behind bell belong below belt bench berry best better between bike bird birth bit bite black
blanket blink block bloom blow blue blueberry board boat body bone boot both bottle bottom bowl box boy branch
brave bread break breath breeze brick bridge bright bring broom brook brush bubble bucket bud build bump bunch
bunny burrow bush busy but butter butterfly button buy by ribbon robin cabin cub club number remember timber
bramble pebble table able about above bumble rub tub web job crab climb lamb baby over ever never river silver
seven even eleven evening every very heavy leave leaves love lovely live lively alive give five drive dive
cave wave save gave have shave glove dove clover cover discover travel gravel velvet village violet violin
visit voice vote vine vest van view fox six mix fix next text wax axe exact explore extra relax taxi quick
quiet quite queen quest question quilt quack quiz squeak squash squeeze liquid equal zoo zero zip zone zebra
zigzag buzz fuzzy dizzy lazy crazy fizz size freeze frozen sneeze snooze bronze hazel maze amaze blaze glaze
after again against age ago agree almost alone already also although among angry animal answer any anybody
anyone anything appear arrive art autumn because become believe beside carry center certain children clever
clothes cookie copy country cousin cozy curious curl decide deer different difficult doctor does done during
early easy edge either empty enjoy enough everybody everyone everything example excite exercise family famous
fast favorite feather few final find fine first flap float flower flutter fold forever fork fort forward four
friend friendly front fruit future gather giggle glad glass glide glow goat goose grape gravity gray group
grumble guide happen hard hay hear hedge hedgehog held hello herb here hide hill hold hole holiday honest
honey hour hundred hurry imagine important inch insect instead invite iron itch jacket jam jelly jewel join
joke journey joy juice jungle junior just kick kind kitchen kite kitty knee knife knock knot known ladder
ladybug language last late leap learn least left lemon lesson let level library lift likely line lion list
lizard lose lost lot loud lucky lullaby lumpy machine magnet maple marble maybe measure medal meet melon melt
member memory messy middle mighty million mirror mitten monkey month moose mossy mostly movie muffin myself
nature near nearly neat neck need needle neighbor noise none nothing notice oak ocean odd off offer office
often okay onion orange order otter
`.trim().split(/\s+/);

// Sentences for the capital letter and punctuation stages.
export const SENTENCES = `
The moon is out. Go to bed, little one.
Is that a berry? No, it is a button.
Stay here, please. I will be right back.
It rained all night, and the pond is full.
Who left these tiny tracks in the snow?
Don't wake the owl. She works at night.
I found a feather, a leaf, and one odd sock.
My paws are cold. Can we go home now?
Wait! You forgot your hat, your map, and me.
That's not a rock. That's a very slow turtle.
Where do the fireflies go when it rains?
We saw a fox on Monday and two on Friday.
The path turns left at the old oak tree.
Nobody told Hazel that the soup was hot.
Listen. Can you hear the river from here?
Bring a light, a rope, and something sweet.
He said it's only wind, but I'm not so sure.
In April, the whole hill smells of wild garlic.
Oh, look! The egg moved. It moved again!
One more story, then sleep. Well, maybe two.
The bees like Clover best. So do I, really.
Under the bridge lives a shy, polite toad.
What's inside the box? Don't shake it, Finn!
Autumn came late, so we ate outside in October.
`.trim().split('\n');
export const NUMBERED = `
We counted 12 ducks, 7 geese, and 1 lost goat.
The oak is 300 years old. I am only 9.
Meet me at 5:30 by the 2 tall pines.
It took 48 steps to cross the old bridge.
Take bus 16, get off at stop 4, then walk.
She baked 24 cookies. Now there are 23.
On June 8, the pond had 150 tadpoles.
Page 67 has a map of all 35 trails.
My pack weighs 6 kilos, and 2 of them are snacks.
Only 10 minutes left, and 90 apples to pick!
`.trim().split('\n');
// Everything a keyboard row has, once or twice, in words that are easy to read.
export const PLACEMENT = 'the quick red fox jumps over a lazy brown dog and six puppies watch with joy while the zebra gives him a very big hug next to the frozen pond';
