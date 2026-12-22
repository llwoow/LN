/* LN 第四章独立诊断，依据原创变式与实际正文。 */
window.LN_PRACTICE_BANK.questions.push(...[
  {
    "id": "em-ch4-depth-01",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-1"
    ],
    "title": "机械角和电角",
    "prompt": "36槽、4极、三相绕组，每极每相槽数 q 与槽电角 α 为何？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "因果与证据"
    ],
    "hint": "先把磁极总数转换为极对数。",
    "transfer": "改为6极，计算 q 与 α，并检查整数槽条件。",
    "steps": [
      "p=2，q=36/(4×3)=3；α=360×2/36=20°。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "q=3，α=10°",
        "feedback": "把机械角当成电角。"
      },
      {
        "id": "b",
        "text": "q=6，α=20°",
        "feedback": "槽数应除以磁极总数乘相数。"
      },
      {
        "id": "c",
        "text": "q=3，α=20°",
        "feedback": "正确。机械角10°乘极对数2。"
      },
      {
        "id": "d",
        "text": "q=3，α=40°",
        "feedback": "把极数误当作极对数。"
      }
    ],
    "answer": [
      "c"
    ]
  },
  {
    "id": "em-ch4-depth-02",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-2"
    ],
    "title": "双层绕组配对",
    "prompt": "24槽、4极双层绕组取 y=5，第22槽上边的回边位于哪个槽的下层？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "因果与证据"
    ],
    "hint": "用循环槽号，不以极距截断。",
    "transfer": "改为整距 y=6，再求回边号。",
    "steps": [
      "槽号22+5=27，越过24后为3。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "第3槽",
        "feedback": "正确。27−24=3。"
      },
      {
        "id": "b",
        "text": "第27槽",
        "feedback": "槽号超出24。"
      },
      {
        "id": "c",
        "text": "第4槽",
        "feedback": "把22+5算成28。"
      },
      {
        "id": "d",
        "text": "第17槽",
        "feedback": "节距方向反了。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-ch4-depth-03",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-3"
    ],
    "title": "单层线圈数与匝数",
    "prompt": "24槽、4极三相单层绕组，每个线圈12匝，每相两个对称并联支路，每相每支路串联匝数是多少？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "推导计算"
    ],
    "hint": "先数边，再数线圈，再分配支路。",
    "transfer": "换成双层绕组且其余不变，重新计算。",
    "steps": [
      "12个线圈，三相每相4个；每支路2个，2×12=24匝。"
    ],
    "type": "numeric",
    "answer": 24,
    "tolerance": 0.001,
    "unit": "匝",
    "rubric": [
      "列出关系并明确定义",
      "独立计算",
      "单位/条件检查"
    ]
  },
  {
    "id": "em-ch4-depth-04",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-4"
    ],
    "title": "短距分布与相电势",
    "prompt": "24槽、4极三相，y=5，N=60匝/相支路、50Hz、每极磁通0.018Wb，Y接。求相电势 Eφ（保留一位小数）。",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "推导计算"
    ],
    "hint": "先求绕组系数，不直接使用4.44fNΦ。",
    "transfer": "改为整距；线电势如何变化？",
    "steps": [
      "τ=6、q=2、α=30°。",
      "kp=sin75°，kd=sin30°/(2sin15°)=0.9659。",
      "Eφ=4.44×50×60×0.018×0.9330≈223.7 V。"
    ],
    "type": "numeric",
    "answer": 223.7,
    "tolerance": 0.2,
    "unit": "V",
    "rubric": [
      "列出关系并明确定义",
      "独立计算",
      "单位/条件检查"
    ]
  },
  {
    "id": "em-ch4-depth-05",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-4"
    ],
    "title": "4.44 电势系数",
    "prompt": "从整距集中线圈的磁链 λ(t)=Φcosωt 推导相电势的4.44系数，并解释分布与短距为何要乘系数。",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "推导计算"
    ],
    "hint": "有效值与峰值之间差√2。",
    "transfer": "如果题目给出的电势是线电势，Y与Δ各如何还原相值？",
    "steps": [
      "e=−dλ/dt=ωΦsinωt，峰值=2πfΦ。",
      "有效值=峰值/√2，所以每匝E=4.44288fΦ。",
      "相绕组N匝，短距源于两导体电势差；分布源于各槽相量和，乘kw=kp kd。"
    ],
    "type": "open",
    "rubric": [
      "e=−dλ/dt=ωΦsinωt，峰值=2πfΦ。",
      "有效值=峰值/√2，所以每匝E=4.44288fΦ。",
      "相绕组N匝，短距源于两导体电势差；分布源于各槽相量和，乘kw=kp kd。"
    ]
  },
  {
    "id": "em-ch4-depth-06",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-5"
    ],
    "title": "抑制空间5次谐波",
    "prompt": "在均匀整数槽模型，并且实际槽节距可以实现时，哪种节距比可使5次谐波短距系数为零？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "因果与证据"
    ],
    "hint": "注意是5倍空间角。",
    "transfer": "对7次谐波寻找接近整距、能令系数为零的β。",
    "steps": [
      "kp5=sin(5βπ/2)。β=4/5时sin2π=0，kp1≈0.9511。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "β=1",
        "feedback": "整距的奇次谐波不为零。"
      },
      {
        "id": "b",
        "text": "β=5/6",
        "feedback": "5×5π/12不是π的整数倍。"
      },
      {
        "id": "c",
        "text": "β=3/4",
        "feedback": "不满足5β/2为整数。"
      },
      {
        "id": "d",
        "text": "β=4/5",
        "feedback": "正确。基波并非零。"
      }
    ],
    "answer": [
      "d"
    ]
  },
  {
    "id": "em-ch4-depth-07",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-5"
    ],
    "title": "槽谐波",
    "prompt": "36槽4极、3相整数槽绕组的一阶齿谐波次数是多少？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "因果与证据"
    ],
    "hint": "这里极对数为2。",
    "transfer": "换成48槽4极，再判断一阶齿谐波。",
    "steps": [
      "Zs/p=36/2=18，一阶齿谐波18±1为17与19。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "5、7",
        "feedback": "这是常见三相旋转磁动势谐波，不是本题的齿谐波。"
      },
      {
        "id": "b",
        "text": "17、19",
        "feedback": "正确。"
      },
      {
        "id": "c",
        "text": "35、37",
        "feedback": "将槽数本身当每电周期槽数。"
      },
      {
        "id": "d",
        "text": "8、10",
        "feedback": "误用磁极总数除槽数。"
      }
    ],
    "answer": [
      "b"
    ]
  },
  {
    "id": "em-ch4-depth-08",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-6"
    ],
    "title": "单相脉振磁动势",
    "prompt": "若单相脉振基波峰值为240A·匝，两个等速反向旋转分量的峰值分别是多少？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "推导计算"
    ],
    "hint": "看的是每个分波。",
    "transfer": "在电流为零的瞬间说明两波如何合成。",
    "steps": [
      "积化和差，两个分波各为原峰值的一半，即120A·匝。"
    ],
    "type": "numeric",
    "answer": 120,
    "tolerance": 0.001,
    "unit": "A·匝",
    "rubric": [
      "列出关系并明确定义",
      "独立计算",
      "单位/条件检查"
    ]
  },
  {
    "id": "em-ch4-depth-09",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "mmf-sec47"
    ],
    "title": "负序和零序",
    "prompt": "定子绕组空间相序 A→B→C，三相电流由正序改为幅值相同的负序，基波合成磁动势如何变化？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "因果与证据"
    ],
    "hint": "只反转时间相序，空间绕组不变。",
    "transfer": "若三相电流改为零序，解释基波及三次空间谐波。",
    "steps": [
      "正序正向、负序反向；幅值仍为单相脉振峰值的1.5倍，同步转速的绝对值不变。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "转向不变、幅值减半",
        "feedback": "不满足负序相量叠加。"
      },
      {
        "id": "b",
        "text": "转向相反、峰值不变",
        "feedback": "正确。"
      },
      {
        "id": "c",
        "text": "磁场完全消失",
        "feedback": "这是理想零序基波的特点。"
      },
      {
        "id": "d",
        "text": "转向相反、速度减半",
        "feedback": "极数频率不变。"
      }
    ],
    "answer": [
      "b"
    ]
  },
  {
    "id": "em-ch4-depth-10",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "mmf-sec47"
    ],
    "title": "5、7次旋向",
    "prompt": "四极50Hz对称三相绕组通以正序基频电流，第5次空间磁动势的机械转速为多少？正方向按基波。",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "推导计算"
    ],
    "hint": "区分基频电流产生的空间波与旋转转子磁密谐波产生的电势。",
    "transfer": "第7次波向何处旋转、速度是多少？",
    "steps": [
      "基波1500 r/min，5次反向，n5=−1500/5=−300 r/min。"
    ],
    "type": "numeric",
    "answer": -300,
    "tolerance": 0.001,
    "unit": "r/min",
    "rubric": [
      "列出关系并明确定义",
      "独立计算",
      "单位/条件检查"
    ]
  },
  {
    "id": "em-ch4-depth-11",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-8"
    ],
    "title": "气隙与励磁电抗",
    "prompt": "其他条件相同，均匀单侧气隙 g 增为2g、铁芯磁位降可忽略，励磁电感与维持原主磁通所需电流怎样变化？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "因果与证据"
    ],
    "hint": "使用线性磁路，先控制同一磁通。",
    "transfer": "若已处于严重饱和，解释为什么线性比例未必成立。",
    "steps": [
      "磁阻正比气隙长度，磁阻加倍、磁导减半；Lm减半，所需安匝与电流约加倍。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "Lm加倍，电流减半",
        "feedback": "磁导随气隙增加下降。"
      },
      {
        "id": "b",
        "text": "Lm不变，电流加倍",
        "feedback": "忽略了励磁电感对磁导的依赖。"
      },
      {
        "id": "c",
        "text": "Lm减半，电流加倍",
        "feedback": "正确，基于线性且其他条件不变。"
      },
      {
        "id": "d",
        "text": "Lm与电流都减半",
        "feedback": "维持原磁通需要更大磁动势。"
      }
    ],
    "answer": [
      "c"
    ]
  },
  {
    "id": "em-ch4-depth-12",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-9"
    ],
    "title": "气隙功率与转矩",
    "prompt": "6极、50Hz感应机，气隙正向功率12kW，电磁转矩约为多少？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "推导计算"
    ],
    "hint": "使用同步机械角速度，不用转子速度。",
    "transfer": "若转差为0.04，计算转换机械功率和转子铜耗。",
    "steps": [
      "p=3，ns=1000r/min，ωs=2π×1000/60≈104.72 rad/s。",
      "Te=12000/104.72≈114.59N·m。"
    ],
    "type": "numeric",
    "answer": 114.59,
    "tolerance": 0.15,
    "unit": "N·m",
    "rubric": [
      "列出关系并明确定义",
      "独立计算",
      "单位/条件检查"
    ]
  },
  {
    "id": "em-ch4-depth-13",
    "course": "electrical-machines",
    "sections": [
      "exam-ch4",
      "book-4-9"
    ],
    "title": "两场空间正交",
    "prompt": "均匀气隙的理想基波模型，若定子与转子磁动势极对数不同，为什么交互平均转矩不能持续存在？",
    "origin": "LN 原创诊断与变式：交流电机理论",
    "skills": [
      "推导计算"
    ],
    "hint": "从空间积分，不只看任一瞬时局部力。",
    "transfer": "若极数相同而相对速度不为零，讨论平均转矩条件。",
    "steps": [
      "对完整机械圆周积分不同整数空间阶次的正弦/余弦乘积，正交积分为0。",
      "磁共能交互项在理想模型无对应平均耦合，因此没有该基波相互作用的平均转矩。",
      "同极数、同转速但相角错开时可产生平均转矩；实际非理想场有附加谐波、磁阻和脉动效应。"
    ],
    "type": "open",
    "rubric": [
      "对完整机械圆周积分不同整数空间阶次的正弦/余弦乘积，正交积分为0。",
      "磁共能交互项在理想模型无对应平均耦合，因此没有该基波相互作用的平均转矩。",
      "同极数、同转速但相角错开时可产生平均转矩；实际非理想场有附加谐波、磁阻和脉动效应。"
    ]
  }
]);
