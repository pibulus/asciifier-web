// ===================================================================
// CURATED BIG-ART ASCII GALLERY COLLECTION
// ===================================================================
// Hand-curated multi-line big ASCII art across Mythology/Dragons,
// Sci-Fi/Space, Retro Tech/BBS, Creatures, and Surreal/Demoscene.
// Cleanly attributed to classic Usenet/BBS traditions & SoftStack studio art.

export interface AsciiArt {
  id: string;
  title: string;
  category: string;
  sourceCategory: string;
  art: string;
  artist: string;
  era?: string;
  sourceUrl: string;
  keywords: string[];
}

export const asciiCollection: AsciiArt[] = [
  // =================================================================
  // DRAGONS & MYTHOLOGY (mythology/dragons)
  // =================================================================
  {
    id: "dragon-wyvern-crest",
    title: "Winged Wyvern",
    category: "dragons",
    sourceCategory: "mythology/dragons",
    artist: "Classic BBS / Usenet Dragon Tradition",
    era: "1990s BBS",
    sourceUrl: "https://www.asciiart.eu/mythology/dragons",
    keywords: ["dragon", "wyvern", "wings", "myth", "fantasy", "fire"],
    art: String
      .raw`                                                 /===-_---~~~~~~~~~------____
                                                |===-~___                _,-'
                 -==\\                         '//~\\   ~~~~'---.___.-~~
             ______-==|                         | |  \\           _-~'
       __--~~~  ,-/-==\\                        | |   '\        ,'
    _-~       /'    |  \\                      / /      \      /
  .'        /       |   \\                   /' /        \   /'
 /  ____  /         |    '\.__/-~~ ~ \ _ _/'  /          \/'
/-'~    ~~~~~---__  |     ~-/~         ( )   /'        _--~'
                  \_|      /        _)   ;  ),   __--~~
                    '~~--_/      _-~/-  / \   '-~ \
                   {\__--_/}    / \\_>- )<__\      \
                   /'   (_/  _-~  | |__>--<__|      |
                  |0  0 _/) )-~     | |__>--<__|      |
                  / /~ ,_/       / /__>---<__/      |
                 o o _//        /-~_>---<__-~      /
                 (^(~          /~_>---<__-      _-~
                ,/|           /__>--<__/     _-~
             ,//('(          |__>--<__|     /                  .----_
            ( ( '))          |__>--<__|    |                 /' _---_~\
         '-)) )) (           |__>--<__|    |               /'  /     ~'\\
        ,/,'//( (             \__>--<__\    \            /'  //        ||
      ,( ( ((, ))              ~-__>--<_~-_  ~--____---~' _/'/        /'
    '~/  )' ) ,/|                 ~-_~>--<_/-__       __-~ _/
  ._-~//( )/ )) '                    ~~-'_/_/ /~~~~~~~__--~
   ;'( ')/ ,)(                              ~~~~~~~~~~
  ' ') '( (/
    '   '  '`,
  },
  {
    id: "dragon-flame-keeper",
    title: "Fire-Breathing Drake",
    category: "dragons",
    sourceCategory: "mythology/dragons",
    artist: "SoftStack Studio (after alt.ascii-art)",
    era: "Classic Motif",
    sourceUrl: "https://www.asciiart.eu/mythology/dragons",
    keywords: ["dragon", "drake", "flame", "fire", "medieval", "myth"],
    art: String.raw`                          ___====-_  _-====___
                    _--^^^#####//      \\#####^^^--_
                 _-^##########// (    ) \\##########^-_
                -############//  |\^^/|  \\############-
              _/############//   (@::@)   \\############\_
             /#############((     \\//     ))#############\
            -###############\\    (oo)    //###############-
           -#################\\  / VV \  //#################-
          -###################\\/      \//###################-
         _#/|##########/\######(   /\   )######/\##########|\#_
         |/ |#/\#/\#/\/  \#/\##\  |  |  /##/\#/  \/\#/\#/\#| \|
         '  |/  V  V  '   V  \#\| |  | |/#/  V   '  V  V  \|  '
            '   '  '      '   / | |  | | \   '      '  '   '
                             (  | |  | |  )
                            __\ | |  | | /__
                           (vvv(VVV)(VVV)vvv)`,
  },
  {
    id: "dragon-eastern-coil",
    title: "Celestial Eastern Dragon",
    category: "dragons",
    sourceCategory: "mythology/dragons",
    artist: "SoftStack Archive Edition",
    era: "BBS Lore",
    sourceUrl: "https://www.asciiart.eu/mythology/dragons",
    keywords: ["eastern", "dragon", "serpent", "clouds", "myth", "celestial"],
    art: String.raw`                 __        .-.
             .-"' .''.    /\\|
     _(\-/)_" ,  .   ,\  /\\\/
    {(#b^d#)} .   ./,  |/\\\/
    '-.(Y).-'  ,  |  , |\.-'
         /~/,_/~~~\,__.-'
        ////~    // ~\\
      =='=='   =='   =='
         .-~~~-.           .-~~~-.
     .-~'       '~-.   .-~'       '~-.
    (   /\     /\   ) (   /\     /\   )
     '~-\ \   / /-~'   '~-\ \   / /-~'
         \ \_/ /           \ \_/ /
          \   /             \   /
           ) (   .~~~~~~~.   ) (
          /   \ (  CLOUD  ) /   \
         (  ~  ) '~~~~~~~' (  ~  )
          '---'             '---'`,
  },
  {
    id: "myth-phoenix-rising",
    title: "Solar Phoenix Rising",
    category: "dragons",
    sourceCategory: "mythology/dragons",
    artist: "SoftStack Studio",
    era: "Demoscene",
    sourceUrl: "https://www.asciiart.eu/mythology/phoenix",
    keywords: ["phoenix", "fire", "bird", "wings", "myth", "sun"],
    art: String.raw`         \                  /
      ____\_      /\      _/____
    /'      '\   /  \   /'      '\
   /  /\  /\  \ / () \ /  /\  /\  \
  /  /  \/  \  \|    |/  /  \/  \  \
 /  / /\  /\ \  \ /\ /  / /\  /\ \  \
|  | /  \/  \ |  |  |  | /  \/  \ |  |
|  |/ /\  /\ \|  |  |  |/ /\  /\ \|  |
 \  \/  \/  \/  /    \  \/  \/  \/  /
  \    /\  /\  /  /\  \  /\  /\    /
   '--'  \/  \/  /  \  \/  \/  '--'
              \ / /\ \ /
               V /  \ V
                / /\ \
               / /  \ \
              /_/    \_\
             ~~~ EMBER ~~~`,
  },
  {
    id: "myth-citadel-castle",
    title: "Obsidian Citadel",
    category: "dragons",
    sourceCategory: "mythology/dragons",
    artist: "Classic BBS Fantasy Archive",
    era: "1990s",
    sourceUrl: "https://www.asciiart.eu/buildings-and-places/castles",
    keywords: ["castle", "citadel", "medieval", "towers", "fantasy", "knight"],
    art: String.raw`                                  |>>>
                                  |
                    |>>>      _  _|_  _         |>>>
                    |        |;| |;| |;|        |
                _  _|_  _    \\.    .  /    _  _|_  _
               |;|_|;|_|;|    \\:. ,  /    |;|_|;|_|;|
               \\..      /    ||;   . |    \\.    .  /
                \\.  ,  /     ||:  .  |     \\:  .  /
                 ||:   |_   _ ||_ . _ | _   _||:   |
                 ||:  .|||_|;|_|;|_|;|_|;|_|;||:.  |
                 ||:   ||.    .     .      . ||:  .|
                 ||: . || .     . .   .  ,   ||:   |       \,/
                 ||:   ||:  ,  _______   .   ||: , |            /'\\
                 ||:   || .   /+++++++\    . ||:   |
                 ||:   ||.    |+++++++| .    ||: . |
              __ ||: . ||: ,  |+++++++|.  . _||_   |
     ____--'~    '--~~__|.    |+++++__|----~    ~'---,              ___
-~--~                   ~---__|,--~'                  ~~----_____-~'   '~----~~`,
  },
  {
    id: "myth-wizard-spire",
    title: "Astral Wizard",
    category: "dragons",
    sourceCategory: "mythology/dragons",
    artist: "SoftStack Studio",
    era: "BBS Fantasy",
    sourceUrl: "https://www.asciiart.eu/mythology/wizards",
    keywords: ["wizard", "magic", "staff", "stars", "fantasy", "hat"],
    art: String.raw`                       .
                      / \
                     / * \
                    /  .  \
                   /_______\
                .-'         '-.
               '---.  o  o .---'
                    |  /\  |
                 .--\  ==  /--.       ✦
                /    '----'    \     /|\
               /   /|      |\   \     |
              /   / |  **  | \   \    |
             /___/  |  /\  |  \___\   |
                |   | /  \ |   |      |
                |   |/    \|   |      |
               _|___|______|___|_     |
              (__________________ )   |`,
  },

  // =================================================================
  // SCI-FI & SPACE (space)
  // =================================================================
  {
    id: "scifi-starship-enterprise",
    title: "Starship Constitution Class",
    category: "space",
    sourceCategory: "space",
    artist: "Christopher Johnson Collection Tradition",
    era: "1990s Usenet",
    sourceUrl: "https://www.asciiart.eu/television/star-trek",
    keywords: ["starship", "enterprise", "scifi", "space", "trek", "ship"],
    art: String.raw`___________________          _-_
\==============_=_/ ____.---'---'---.____
            \_ \    \----._________.----/
              \ \   /  /    '-_-'
          __,--'.'-'..'-_
         /____          ||
              '--.____,-'`,
  },
  {
    id: "scifi-saturn-v",
    title: "Saturn V Launch Pad",
    category: "space",
    sourceCategory: "space",
    artist: "NASA / Classic ASCII Space Archive",
    era: "Apollo Lore",
    sourceUrl: "https://www.asciiart.eu/space/rockets",
    keywords: ["rocket", "saturn", "nasa", "moon", "apollo", "launch"],
    art: String.raw`                       !
                       ^
                      / \
                     /___\
                    |=   =|
                    |     |
                    |  U  |
                    |  S  |
                    |  A  |
                    |     |
                    |     |
                    |     |
                   /|##!##|\
                  / |##!##| \
                 /  |##!##|  \
                |  / ^ | ^ \  |
                | /  ( | )  \ |
                |/   ( | )   \|
                    ((   ))
                   ((  :  ))
                   ((  :  ))
                    ((   ))
                     (( ))
                      ( )
                       .
                       .`,
  },
  {
    id: "scifi-ufo-abduction",
    title: "Midnight Saucer Beam",
    category: "space",
    sourceCategory: "space",
    artist: "SoftStack Studio",
    era: "X-Files Era",
    sourceUrl: "https://www.asciiart.eu/space/aliens",
    keywords: ["ufo", "alien", "saucer", "beam", "space", "scifi"],
    art: String.raw`              .     .       .  .   . .   .   . .    +  .
         .     .  :     .    .. :. .___---------___.
              .  .   .    .  :.:. _".^ .^ ^.  '.. :"-_. .
           .  :       .  .  .:../:            . .^  :.:\.
               .   . :: +. :.:/: .   .    .        . . .:\
        .  :    .     . _ :::/:               .  ^ .  . .:\
         .. . .   . - : :.:./.                        .  .:\
         .      .     . :..|:                    .  .  ^. .:|
           .       . : : ..||        .                . . !:|
         .     . . . ::. ::\(                           . :)/
        .   .     : . : .:.|. ######              .#######::|
         :.. .  :-  : .:  ::|.#######           ..########:|
        .  .  .  ..  .  .. :\ ########          :######## :/
         .        .+ :: : -.:\ ########       . ########.:/
           .  .+   . . . . :.:\. #######       #######..:/
             :: . . . . ::.:..:.\           .   .   ..:/
          .   .   .  .. :  -::::.\.       | |     . .:/
             .  :  .  .  .-:.":.::.\             ..:/
        .      -.   . . . .: .:::.:.\.           .:/
       .   .   .  :      : ....::_:..:\   ___.  :/
          .   .  .   .:. .. .  .: :.:.:\       :/
            +   .   .   : . ::. :.:. .:.|\  .:/|
            .         +   .  .  ...:: ..|  --.:|
       .      . . .   .  .  . ... :..:.."(  ..)"
        .   .       .      :  .   .: ::/  .  .::\ `,
  },
  {
    id: "scifi-ringed-planet",
    title: "Deep Orbit Saturn",
    category: "space",
    sourceCategory: "space",
    artist: "SoftStack Studio",
    era: "Cosmos",
    sourceUrl: "https://www.asciiart.eu/space/planets",
    keywords: ["saturn", "planet", "rings", "stars", "cosmos", "space"],
    art: String.raw`      .       *             .       +          .
                  .                      .
   .       +         .-"""-.       .              *
                   .'  .-.  '.
                  /   /   \   \        .     +
           _.----|   |  o  |   |----._
       .-~'      |   |     |   |      '~-.
      (    .-----'    \   /    '-----.    )
       '~-._       '.  '-'  .'       _.-~'
            '~----.__''---''__.----~'
      *       .      '~~~~~'       .          .
          +                 *           +`,
  },
  {
    id: "scifi-mecha-sentinel",
    title: "Heavy Mecha Sentinel",
    category: "space",
    sourceCategory: "space",
    artist: "SoftStack Studio",
    era: "90s Mecha",
    sourceUrl: "https://www.asciiart.eu/electronics/robots",
    keywords: ["robot", "mecha", "cyber", "scifi", "android", "mech"],
    art: String.raw`                   .-----------.
                  /  .-------.  \
                 |  | [◉] [◉] |  |
                 |  '---------'  |
                  \____|===|____/
             .-----'   '---'   '-----.
            /  /=================\    \
           /  /  |  [  CORE  ]  | \    \
          |  |   |  [ ▓▓▓▓▓▓▓ ] |  |    |
          |  |   |  [ ░░░░░░░ ] |  |    |
          |  |   |______________|  |    |
          |__|     |   |   |   |   |____|
          (==)     |===|===|===|   (====)
           ||      |   |   |   |     ||
           ||     _|___|   |___|_    ||
                  |____|   |____|`,
  },
  {
    id: "scifi-cyber-skyline",
    title: "Neon Megacity 2099",
    category: "space",
    sourceCategory: "space",
    artist: "SoftStack Studio",
    era: "Cyberpunk",
    sourceUrl: "https://www.asciiart.eu/buildings-and-places/cities",
    keywords: ["cyberpunk", "city", "skyline", "neon", "scifi", "future"],
    art: String.raw`         .    *         |         .        *        .
                       /|\
          ___          |||     _____           ___
         |:::|   ____  |||    |:::::|   ____  |:::|
   ____  |:::|  |::::| |||    |:::::|  |::::| |:::|  ____
  |::::| |:::|  |::::| |||___ |:::::|  |::::| |:::| |::::|
  |::::| |:::|__|::::| |:::::||:::::|__|::::| |:::| |::::|
  |::::| |:::::::::::| |:::::||:::::::::::::| |:::| |::::|
  |::::|_|:::::::::::|_|:::::||:::::::::::::|_|:::|_|::::|
  |::::::::::::::::::::::::::::::::::::::::::::::::::::::|
  |▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓|
  ========================================================
  ~~~  ~~~    ~~~~~    ~~~   ~~~~~~   ~~~   ~~~~~   ~~~`,
  },

  // =================================================================
  // RETRO TECH & BBS (computers)
  // =================================================================
  {
    id: "tech-macintosh-1984",
    title: "Macintosh 128K (1984)",
    category: "computers",
    sourceCategory: "computers",
    artist: "Classic Apple / BBS Archive",
    era: "1984",
    sourceUrl: "https://www.asciiart.eu/computers/computers",
    keywords: ["mac", "macintosh", "apple", "retro", "computer", "1984"],
    art: String.raw`         .____________________________.
         | .------------------------. |
         | |                        | |
         | |     hello, world.      | |
         | |                        | |
         | |        [ ^_^ ]         | |
         | |                        | |
         | '------------------------' |
         |                            |
         |  []          [========]   |
         |____________________________|
         /____________________________\
        /  [][][][][][][][][][][][][]  \
       /   [][][][][][][][][][][][][]   \
      /__________________________________\ `,
  },
  {
    id: "tech-commodore-crt",
    title: "Commodore Workstation",
    category: "computers",
    sourceCategory: "computers",
    artist: "C64 Demoscene Tradition",
    era: "1980s",
    sourceUrl: "https://www.asciiart.eu/computers/computers",
    keywords: ["commodore", "c64", "crt", "bbs", "terminal", "retro"],
    art: String.raw`      _______________________________________
     /                                       \
    |  .-----------------------------------.  |
    |  | **** COMMODORE 64 BASIC V2 ****   |  |
    |  |  64K RAM SYSTEM  38911 BASIC FREE |  |
    |  |                                   |  |
    |  | READY.                            |  |
    |  | LOAD"*",8,1                       |  |
    |  | █                                 |  |
    |  '-----------------------------------'  |
    |   (o)                         [PWR]     |
     \_______________________________________/
            |_______________________|
       .---------------------------------.
      / [F1][1][2][3][4][5][6][7][8][9]   \
     /  [Q][W][E][R][T][Y][U][I][O][P]     \
    /   [A][S][D][F][G][H][J][K][L][RET]    \
   /_________________________________________\ `,
  },
  {
    id: "tech-cassette-mixtape",
    title: "Chrome 90 Mixtape",
    category: "computers",
    sourceCategory: "computers",
    artist: "SoftStack Tape Lab",
    era: "1980s",
    sourceUrl: "https://www.asciiart.eu/music/cassettes",
    keywords: ["cassette", "tape", "mixtape", "music", "retro", "analog"],
    art: String.raw`   ____________________________________________________
  /  ________________________________________________  \
 |  |  SIDE A            CR-90         HIGH BIAS    |  |
 |  |  ____________________________________________  |  |
 |  | |                                            | |  |
 |  | |     .-""""-.                  .-""""-.     | |  |
 |  | |    /  .--.  \   [▓▓▓▓▓▓▓▓]   /  .--.  \    | |  |
 |  | |   |  ( () )  |  [░░░░░░░░]  |  ( () )  |   | |  |
 |  | |    \  '--'  /                \  '--'  /    | |  |
 |  | |     '-....-'                  '-....-'     | |  |
 |  | |____________________________________________| |  |
 |  |________________________________________________|  |
 |        /   o      [  ]        [  ]      o   \        |
  \______/______________________________________\______/`,
  },
  {
    id: "tech-arcade-cabinet",
    title: "Midnight Arcade Cabinet",
    category: "computers",
    sourceCategory: "computers",
    artist: "SoftStack Arcade",
    era: "1980s",
    sourceUrl: "https://www.asciiart.eu/video-games",
    keywords: ["arcade", "game", "cabinet", "joystick", "retro", "pixel"],
    art: String.raw`          .---------------------------.
         /   [  A S C I I   F I R E  ] \
        |===============================|
        |  .-------------------------.  |
        |  |   /\   /\   /\   /\     |  |
        |  |  (oo) (oo) (oo) (oo)    |  |
        |  |                         |  |
        |  |          ^              |  |
        |  |         /|\             |  |
        |  |  SCORE 098200   1UP     |  |
        |  '-------------------------'  |
       /   (●)            (A) (B)        \
      /_____|_____________________________\
      |    ___________________________    |
      |   |  [ 25¢ ]        [ 25¢ ]  |    |
      |   |   PUSH           PUSH    |    |
      |   |__________________________|    |
      |___________________________________|`,
  },
  {
    id: "tech-gameboy-pocket",
    title: "Pocket Cartridge Deck",
    category: "computers",
    sourceCategory: "computers",
    artist: "SoftStack Studio",
    era: "1989",
    sourceUrl: "https://www.asciiart.eu/video-games",
    keywords: ["gameboy", "handheld", "nintendo", "retro", "cartridge"],
    art: String.raw`        .-------------------------.
        | .---------------------. |
        | |  .---------------.  | |
        | |  |  SUPER PIXEL  |  | |
        | |  |   > START     |  | |
        | |  |     OPTIONS   |  | |
        | |  |               |  | |
        | |  '---------------'  | |
        | |  • BATTERY          | |
        | '---------------------' |
        |                         |
        |     _|_          (A)    |
        |    |_ _|     (B)        |
        |      |                  |
        |       [SEL] [STR]   /// |
        |                    ///  |
        '------------------------'`,
  },
  {
    id: "tech-vinyl-turntable",
    title: "Direct-Drive Turntable",
    category: "computers",
    sourceCategory: "computers",
    artist: "SoftStack Studio",
    era: "Analog Hi-Fi",
    sourceUrl: "https://www.asciiart.eu/music",
    keywords: ["vinyl", "record", "turntable", "dj", "music", "hi-fi"],
    art: String.raw`     ___________________________________________
    |        .-""""""""-.            (●)        |
    |     .-'  .------.  '-.         /          |
    |    /   .'  .--.  '.   \       /           |
    |   |   /   ( () )   \   |     /            |
    |   |   \    '--'    /   |    /             |
    |    \   '.        .'   /    []             |
    |     '-.  '------'  .-'                    |
    |        '-........-'       [33] [45] [▶]   |
    |___________________________________________|`,
  },

  // =================================================================
  // CREATURES & WILD (animals/creatures)
  // =================================================================
  {
    id: "creature-newt-cat",
    title: "Tortoiseshell Watchcat",
    category: "creatures",
    sourceCategory: "animals/creatures",
    artist: "Classic Usenet / Newt Tribute",
    era: "Timeless",
    sourceUrl: "https://www.asciiart.eu/animals/cats",
    keywords: ["cat", "newt", "kitty", "tortoiseshell", "animal", "pet"],
    art: String.raw`                       _
                       '*-.
                        )  _'-.
                       .  : '. .
                       : _   '  \
                       ; *' _.   '*-._
                       '-.-'          '-.
                         ;       '       '.
                         :.       .        \
                         . \  .   :   .-'   .
                         '  '+.;  ;  '      :
                         :  '  |    ;       ;-.
                         ; '   : :'-:     _.'* ;
                      .*' /  .*' ; .*'- +'  '*'
                      '*-*   '*-*  '*-*'`,
  },
  {
    id: "creature-great-owl",
    title: "Midnight Great Owl",
    category: "creatures",
    sourceCategory: "animals/creatures",
    artist: "Classic Usenet Bird Archive",
    era: "1990s",
    sourceUrl: "https://www.asciiart.eu/animals/birds-land",
    keywords: ["owl", "bird", "night", "wisdom", "forest", "creature"],
    art: String.raw`                  , _ ,
                 ( o o )
                /' ' '\
                |'''''''|
                |\\'''//|
                   """
              .-""""""-.
            .'  _    _  '.
           /   (O)  (O)   \
          |       \/       |
          |    .-'  '-.    |
           \  /  /||\  \  /
            \/  //||\\  \/
               ///||\\\
              ////||\\\\
             '====^^===='
               ||    ||
             ==++====++==`,
  },
  {
    id: "creature-howling-wolf",
    title: "Moonlit Wolf",
    category: "creatures",
    sourceCategory: "animals/creatures",
    artist: "Classic ASCII Nature Archive",
    era: "1990s",
    sourceUrl: "https://www.asciiart.eu/animals/wolves",
    keywords: ["wolf", "moon", "howl", "night", "wild", "animal"],
    art: String.raw`                     .---.
                    /     \
                    \     /
                     '---'
                         __
                        /  \
                       / ..|\
                      (_\  |_)
                      /  \@'
                     /     \
                 _  /  '   |
                \\/  \  | _\
                 \   /_ || \\_
                  \____)|_) \_)`,
  },
  {
    id: "creature-deep-octopus",
    title: "Abyssal Octopus",
    category: "creatures",
    sourceCategory: "animals/creatures",
    artist: "SoftStack Ocean Lab",
    era: "Marine Lore",
    sourceUrl: "https://www.asciiart.eu/animals/octopuses",
    keywords: ["octopus", "ocean", "tentacles", "sea", "creature"],
    art: String.raw`                   .-""""""-.
                 .'          '.
                /   O      O   \
               :                :
               |    \      /    |
               :     '----'     :
                \  .-.    .-.  /
             .-~' (   )  (   ) '~-.
          .-~    / '-'    '-' \    ~-.
        .'     .'  /|  ||  |\  '.     '.
       /     .'   / |  ||  | \   '.     \
      (    .'    /  |  ||  |  \    '.    )
       '--'     (   |  ||  |   )     '--'
                 '--'  ''  '--'`,
  },
  {
    id: "creature-skull-roses",
    title: "Memento Mori Skull",
    category: "creatures",
    sourceCategory: "animals/creatures",
    artist: "BBS Punk Archive",
    era: "1990s BBS",
    sourceUrl: "https://www.asciiart.eu/art-and-design/skulls",
    keywords: ["skull", "punk", "gothic", "bones", "dark", "metal"],
    art: String.raw`                 .ed"""" """$$$$be.
               -"           ^""**$$$e.
             ."                   '$$$c
            /                      "4$$b
           d  3                      $$$$
           $  *                   .$$$$$$
          .$  ^c           $$$$$e$$$$$$$$.
          d$L  4.         4$$$$$$$$$$$$$$b
          $$$$b ^ceeeee.  4$$ECL.F*$$$$$$$
          $$$$P d$$$$F $ $$$$$$$$$- $$$$$$
          3$$$F "$$$$b   $"$$$$$$$  $$$$*"
           $$P"  "$$b   .$ $$$$$...e$$
            *c    ..    $$ 3$$$$$$$$$$eF
              %ce""    $$$  $$$$$$$$$$*
               *$e.    *** d$$$$$"L$$
                $$$      4J$$$$$% $$$
               $"'$=e....$*$$**$cz$$"
               $  *=%4.$ L L$ P3$$$F
               $   "%*ebJLzb$e$$$$$b
                %..      4$$$$$$$$$$
                 $$$e   z$$$$$$$$$$%
                  "*$c  "$$$$$$$P"
                    """*$$$$$$$"`,
  },

  // =================================================================
  // SURREAL & DEMOSCENE (art-and-design)
  // =================================================================
  {
    id: "surreal-impossible-cube",
    title: "Impossible Penrose Cube",
    category: "surreal",
    sourceCategory: "art-and-design",
    artist: "Demoscene Geometry Archive",
    era: "Classic Illusion",
    sourceUrl: "https://www.asciiart.eu/art-and-design/geometries",
    keywords: [
      "cube",
      "impossible",
      "escher",
      "geometry",
      "optical",
      "illusion",
    ],
    art: String.raw`           __________________________
          /\                         \
         /  \_________________________\
        /   /                         /
       /   /     _______________     /
      /   /     /\              \   /
     /   /     /  \______________\ /
    /   /     /   /              /
   /   /     /   /              /
  /   /     /   /              /
 /   /_____/   /              /
 \            /              /
  \__________/              /
             \             /
              \___________/`,
  },
  {
    id: "surreal-all-seeing-pyramid",
    title: "Oracle Pyramid",
    category: "surreal",
    sourceCategory: "art-and-design",
    artist: "SoftStack Digital Mysticism",
    era: "SubGenius",
    sourceUrl: "https://www.asciiart.eu/art-and-design/escher",
    keywords: ["pyramid", "eye", "oracle", "mystic", "geometry", "surreal"],
    art: String.raw`                        ✦
                       / \
                      /   \
                     / .-. \
                    / ( ◉ ) \
                   /   '-'   \
                  /===========\
                 /  /\  |  /\  \
                /  /  \ | /  \  \
               /  /____\|/____\  \
              /===================\
             /  ▓▓  ░░  ▓▓  ░░  ▓▓ \
            /_______________________\ `,
  },
  {
    id: "surreal-bonsai-zen",
    title: "Terminal Bonsai",
    category: "surreal",
    sourceCategory: "art-and-design",
    artist: "Unix Cbonsai Tradition",
    era: "Terminal Craft",
    sourceUrl: "https://www.asciiart.eu/plants/trees",
    keywords: ["bonsai", "tree", "zen", "plant", "nature", "unix"],
    art: String.raw`                &&& &&  & &&
            && &\/&\|& ()|/ @, &&
            &\/(/&/&||/& /_/)_&/_&
         &() &\/&|()|/&\/ '%" & ()
        &_\_&&_\ |& |&&/&__%_/_& &&
      &&   && & &| &| /& & % ()& /&&
       ()&_---()&\&\|&&-&&--%---()~
           &&     \|||
                   |||
                   |||
                   |||
             , -=-~  .-^- _
          .====================.
          |   ~  BONSAI . SH   |
          '===================='`,
  },
  {
    id: "surreal-vhs-portal",
    title: "Signal Horizon Grid",
    category: "surreal",
    sourceCategory: "art-and-design",
    artist: "SoftStack Demoscene",
    era: "Vaporwave",
    sourceUrl: "https://www.asciiart.eu/art-and-design",
    keywords: ["horizon", "sun", "grid", "vaporwave", "synthwave", "retro"],
    art: String.raw`                   .---""""""""---.
               .-"                  "-.
             .'   __________________   '.
            /   ======================   \
           |   ------------------------   |
           |   ========================   |
            \   ----------------------   /
      _______'._                      _.'_______
     /    /    /    /    |    \    \    \    \
    /____/____/____/_____|_____\____\____\____\
   /      /      /       |       \      \      \
  /______/______/________|________\______\______\
 /        /        /     |     \        \        \
/________/________/______|______\________\________\ `,
  },
];

export function getArtByCategory(category: string): AsciiArt[] {
  if (!category || category === "all") return asciiCollection;
  return asciiCollection.filter(
    (art) => art.sourceCategory === category || art.category === category,
  );
}

export function searchAsciiCollection(
  category: string,
  query = "",
): AsciiArt[] {
  const pool = getArtByCategory(category);
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return pool;

  const terms = normalizedQuery.split(/\s+/).filter(Boolean);
  return pool.filter((item) => {
    const haystack = [
      item.title,
      item.artist,
      item.category,
      item.sourceCategory,
      item.era ?? "",
      ...item.keywords,
    ]
      .join(" ")
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}

export function getRandomArt(category?: string): AsciiArt {
  const pool = category ? getArtByCategory(category) : asciiCollection;
  const activePool = pool.length > 0 ? pool : asciiCollection;
  return activePool[Math.floor(Math.random() * activePool.length)];
}
