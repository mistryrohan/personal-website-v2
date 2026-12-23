"""Joined pen runs drawn from the second specimen, independent of font size.
Each group is an ordered list of (horizontal offset, path, pen width multiplier).
Light hairlines model the connecting stroke where the pen nearly lifts.
"""
def joined(forms):
    def glyph(c,x=0):
        return (x,forms[c],1.)
    def ink(x,d):
        return (x,d,1.)
    def link(x,d):
        return (x,d,.72)
    e=ink(0,'M0 39 C17 36 27 26 20 24 C9 21 1 39 12 46 Q15 49 21 48')
    def exit_e(x,extra=0):
        return ink(x,'M0 39 C11 37 26 25 18 24 C8 22 0 39 10 45 Q18 52 31 43')
    r=ink(0,'M3 30 Q6 42 5 49 C6 36 12 22 26 24')
    a=ink(0,'M22 25 C10 19 -3 48 8 49 Q18 50 23 31 L22 25 Q23 48 33 46')
    c=ink(0,'M15 25 C9 17 -2 43 7 48 Q13 51 20 47')
    t=ink(0,'M12 2 Q16 31 22 49 M2 25 Q13 23 21 24')
    s=ink(0,'M16 23 C16 10 -5 21 6 29 C13 34 25 46 14 49 Q7 50 5 43')
    # The terminal loop in the signed surname is lower than a detached r.
    tr=[t,link(0,'M20 24 Q31 24 39 27'),ink(0,'M39 27 C33 29 32 45 35 46 C43 40 28 20 59 24')]
    er=[e,link(0,'M21 48 Q26 48 39 32'),(36,r[1],1.)]
    ee=[e,link(0,'M21 48 Q25 48 34 39'),exit_e(34)]
    eer=ee[:-1]+[(x+34,d,f) for x,d,f in er]
    ne=[ink(0,'M2 29 Q5 38 4 49 C6 23 12 20 21 37 Q26 44 31 44'),link(0,'M31 44 Q35 44 39 39')]
    ep=[e,link(0,'M21 48 Q28 48 42 29'),glyph('p',39)]
    se=[s,link(0,'M5 43 Q27 42 39 39')]
    Se=[ink(0,'M15 13 C11 -2 -7 16 6 25 C23 41 22 58 6 44 L4 40'),link(0,'M4 40 Q24 41 39 39')]
    ar=[a,link(0,'M33 46 Q38 46 42 35'),glyph('r',38)]
    re=[ink(0,'M2 30 Q4 49 6 48 C9 41 7 25 22 30'),link(0,'M22 30 Q25 34 29 39'),exit_e(29)]
    ce=[c,link(0,'M20 47 L31 39'),exit_e(31)]
    # The crossbar travels up into the ascender. Keep the downstroke of
    # the h continuous with that hairline, even in alternate shapes.
    th=[ink(0,'M8 8 Q11 29 19 49'),
        link(0,'M0 29 C15 29 28 18 30 3'),
        ink(0,'M30 3 C29 12 31 36 33 48 C44 29 49 18 55 47')]
    yth=[ink(0,'M2 26 C1 41 16 53 20 25 C31 48 26 78 16 74 Q7 70 11 57')]
    yth += [(x+32,d,f) for x,d,f in th]
    # In Education, the c exits into a, then the a rises to meet t.
    ca=[c,link(0,'M20 47 Q27 44 31 37'),(26,a[1],1.)]
    at=[link(0,'M33 46 Q40 46 48 23'),glyph('t',35)]
    return {
        'th':th, 'yth':yth, 'at':[a]+at,
        'cat':ca+[(x+26,d,f) for x,d,f in at],
        'ee':ee, 'eer':eer, 'nee':ne+[(x+39,d,f) for x,d,f in ee],
        'neer':ne+[(x+39,d,f) for x,d,f in eer],
        'ep':ep, 'es':[e,link(0,'M21 48 Q34 43 51 34'),
            ink(0,'M51 34 C60 28 54 21 46 25 C36 31 61 35 60 45 Q58 54 46 49')],
        'er':er, 're':re, 'ar':ar, 'are':ar[:2]+[(x+38,d,f) for x,d,f in re],
        'Sep':Se+[(x+39,d,f) for x,d,f in ep],
        'sep':se+[(x+39,d,f) for x,d,f in ep],
        'ce':ce, 'ca':ca,
        'ac':[a,link(0,'M33 46 Q38 46 41 40'),glyph('c',37)],
        'tr':tr,'try':tr+[link(0,'M59 24 C50 35 66 40 77 25'),
            ink(0,'M77 25 C87 74 66 88 48 70')],
        'ts':[t,link(0,'M21 24 Q29 24 37 25'),glyph('s',34)],
        'ry':[r,link(0,'M27 24 C22 36 37 40 47 25'),ink(0,'M47 25 C57 74 36 89 18 70')],
    }
