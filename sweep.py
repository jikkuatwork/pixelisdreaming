"""Find the smallest model that learns a rule. Edit SIZES, then: python sweep.py --steps 6000
Prints scores only; it does not touch weights.json or play.html."""
import train
train.SIZES = {  # name: width, layers, heads, columns of memory
    "w12_L2": (12, 2, 2, 48), "w16_L2": (16, 2, 2, 48), "w16_L1_h4": (16, 1, 4, 48),
    "w24_L1": (24, 1, 4, 48), "w20_L2": (20, 2, 4, 48), "w24_L2": (24, 2, 4, 48),
}
train.json.dump = lambda *a, **k: None
train.os.path.exists = lambda p: False
train.main()
