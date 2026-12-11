import Image from "next/image";

/**
 * Login "ASCII Meadow" backdrop, matching the Figma source.
 *
 * Every layer lives in a single 1920×1080 frame:
 *   1. the supplied landscape photo (object-cover + 12px blur)
 *   2. an atmospheric veil (two flat tints)
 *   3. a monospace glyph "contours" layer (IBM Plex Mono, 18px)
 *
 * The frame is rendered at native size and scaled by one factor, so the photo
 * and the glyph text stay locked together exactly as designed.
 */

// Transcribed verbatim from Figma node 487:169 ("Glyph contours / angular meadow").
const GLYPH_CONTOURS = `
\\
|


              >|x+>                                                                                                        <~->
               *=x+                                                                                            > ~-   -^|\\/ <
               +* %/ <\\++=\\                                     >|~                                          <~/+=\\/ =x/^<~
           ~->|x#^&%+ =x/>|\\                    /^|~           ~   ~-                                    ^=x/ |\\++&x++<    \\
        ~++=%+ |\\/>    |x +<                                       <                                   |x+^|\\-    ^|\\     ><
        |\\    -^=x *|\\/+=~                      <\\/                >|\\-                             |\\++=~   ~     += ->    <
         |x *=\\-^&~+^  -                          ~->                <\\/  ~                           ~+^<~/^       ^=x+^ \\/^=x+
             ^| -+|x+><                                                ~/^|\\/^|\\+ |\\/><~           ~/^= /^      -  ~ ><  ^|\\- <\\
               |x+^ %+   -^                                                 ~->       >            <\\/^|         /+<     ->|\\-
                 x#>&x/ |\\/+                                                                 ~/^=x++ x+><~       \\/          ~-
          ~/^|\\/ |x/^|      ^                                                              ->     ~/*&\\          |\\            -
          =  >   >=x +|  ^=\\                                                                      =%#^       > ~ >=\\/^< -      ~
~-   ->< -^=\\ >   +&~#^  />                                                                     \\++=\\      <\\/^|     /^|x/> ~  <
<~   ~ >   >|\\    ++ x+ |~                                                                     >=x/       /^<~/^|\\   \\/>|\\/^=~-
              ~-> \\/  x/^|                                                                 ->  /+=            ~   \\++|   <\\/^=x/
                -^|x  =x+ <                                                                     +*|          ><\\+ =x-  \\ ^ ~ +=x
                ~/ |\\  &x/^                                                                     x#^        |\\/^=x++   + \\  <\\-^|
                 x/>|  ^&x/                                                                    ^&x       x#*=x ^<   <\\ ^  -
                 =x/+| -+= /                     |\\/^|x+^|~ ^|\\-                               /*&x/ <\\ *&%#*&x  <  ^|   <
                 >= #*|%#+<    \\/^<\\/^=x+ &x+*&%#*&% *&x/>  -^= #+                               *&%#*&%#+= /^|\\   x+^ \\-
                     #+ x  |%#*&%# &%#*&%#*&% *&%+>|\\/>< -  ~   x#+                               +& #*&x       ~/^ \\-+=
<\\/^<                \\+>&\\+ &%++|x+*&x >  -+| />  -><~-><\\/  ~   \\#+                                              - | #*       >
>|\\     ^   ^|  ^<    x *=%#^|~             ><   =x ^  ->=x/+&\\  |%/^|\\/^|\\ ^|x++=x++= ++|\\++=\\/^ x++=x+^|\\/ |\\++|  *|x +=\\/^|\\/
/           - < -> \\- |~ +&x                /   -*|   |\\  =x#+  /^&\\ +=x++=x++= ++=x++=x++ x++=x++=x+ =x++=x++|\\ >|x# =x/^| /^|\\
x/ <~   \\  |  ^=\\ +=x++|~++                < /> \\# < /+   ^=% > ~/+ x++= +^|\\/^|\\/^ \\/^<~-><~/ |~      <           < -^|
=x/^|\\++=x ^<\\/^|x++< +^< -          ~ >|    ~  |%-^|x ^    < / | +>=\\-><\\/> \\->              -><   <\\- <~           \\ >   ><
>|\\ ^=x#*=x-    ><        ~-><\\/>       >|\\ ^|  +&\\++|x+    ^ x/*& ++                    <      >   ^|  ^|\\/^|\\/^ x/^<~/+=x+ =x/
  <\\/^= /^|~-    >    <~    -      \\/ <  >=\\/+  +*| /+=x+> ~/  %- |x/                                               - < -><   <
                                       |\\++  +  x#      x+    +&\\+ =
                                                 x  =x+ =\\   \\+^=x+
                                                   / =x#+                                                         \\
                                                 ^=   |x     ^


                                                                                         = /^
                                                                                                                        /
                                                                                                                       |      +|
                                                                                                                        |    x+

                                                                                                                             ^=x


`;

export function AuthMeadow() {
  return (
    <div aria-hidden="true" className="auth-meadow-frame">
      <Image
        src="/resources/login/meadow.png"
        alt=""
        fill
        priority
        sizes="1920px"
        className="object-cover blur-[12px] [inset:-24px] !h-[calc(100%+48px)] !w-[calc(100%+48px)]"
      />
      <div className="auth-meadow-veil absolute inset-0" />
      <div className="auth-meadow-glyphs absolute inset-0">
        {GLYPH_CONTOURS}
      </div>
    </div>
  );
}
