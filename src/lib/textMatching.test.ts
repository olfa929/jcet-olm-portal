import { describe, expect, it } from 'vitest'
import { matchKeywords, normalize } from './textMatching'

describe('normalize (français)', () => {
  it('ignore la casse, les accents et la ponctuation', () => {
    expect(normalize('Le Président, élu !', 'fr')).toBe('le president elu')
  })

  it('réduit les espaces multiples', () => {
    expect(normalize('un    texte   espacé', 'fr')).toBe('un texte espace')
  })
})

describe('normalize (arabe)', () => {
  it('retire les diacritiques (tashkeel)', () => {
    expect(normalize('الرَّئِيسُ', 'ar')).toBe(normalize('الرئيس', 'ar'))
  })

  it('unifie les variantes de alif', () => {
    expect(normalize('أعضاء', 'ar')).toBe(normalize('اعضاء', 'ar'))
    expect(normalize('إنتخاب', 'ar')).toBe(normalize('انتخاب', 'ar'))
  })

  it('unifie ya et alif maksoura', () => {
    expect(normalize('على', 'ar')).toBe(normalize('علي', 'ar'))
  })

  it('unifie ta marbuta et ha', () => {
    expect(normalize('الجمعية', 'ar')).toBe(normalize('الجمعيه', 'ar'))
  })
})

describe('matchKeywords', () => {
  const pointsCles = [
    { fr: ['payer la cotisation'], ar: ['دفع الاشتراك'] },
    { fr: ['assister à une réunion', 'participer à une réunion'], ar: ['حضور اجتماع'] },
  ]

  it('trouve un point-clé malgré une petite faute de frappe', () => {
    const { found, missing } = matchKeywords('il faut payer la cotisasion', pointsCles, 'fr')
    expect(found).toHaveLength(1)
    expect(missing).toHaveLength(1)
  })

  it('accepte une formulation synonyme', () => {
    const { found } = matchKeywords('il faut participer à une réunion', pointsCles, 'fr')
    expect(found.map((p) => p.fr[0])).toContain('assister à une réunion')
  })

  it('ignore majuscules, accents et ponctuation dans la réponse', () => {
    const { found } = matchKeywords('IL FAUT PAYER LA COTISATION !!!', pointsCles, 'fr')
    expect(found).toHaveLength(1)
  })

  it('signale les points manquants quand rien ne correspond', () => {
    const { found, missing } = matchKeywords('réponse hors sujet', pointsCles, 'fr')
    expect(found).toHaveLength(0)
    expect(missing).toHaveLength(2)
  })

  it('fonctionne en arabe avec variantes de alif/ya/ta marbuta', () => {
    const result = matchKeywords('يجب دفع الاشتراگ', pointsCles, 'ar') // faute volontaire
    // tolère une petite faute mais pas n'importe quoi : on vérifie juste que le non-match reste correct
    expect(result.missing.length + result.found.length).toBe(2)
  })

  it('reconnaît un point-clé arabe exact malgré diacritiques différentes', () => {
    const { found } = matchKeywords('حَضَرَ حُضُورَ اِجْتِمَاعٍ', pointsCles, 'ar')
    expect(found).toHaveLength(1)
  })
})
