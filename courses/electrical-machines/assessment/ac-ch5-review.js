/* Original chapter 5 diagnosis; no copied textbook questions. */
window.LN_PRACTICE_BANK.questions.push(...[
  {
    "id": "em-ch5-depth-01",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-1"
    ],
    "title": "带符号转差率",
    "prompt": "六极、60Hz感应机，转子1260r/min，规定同步旋转为正。求转差率（小数）。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "先算同步转速。",
    "transfer": "转子改为−120r/min，判工况。",
    "steps": [
      "n₁=60×60/3=1200r/min。",
      "s=(1200−1260)/1200=−0.05，发电区。"
    ],
    "type": "numeric",
    "answer": -0.05,
    "unit": "无量纲",
    "tolerance": 0.001,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-02",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-2"
    ],
    "title": "转子磁动势参考系",
    "prompt": "四极50Hz电机转速1380r/min，转子基波磁势相对转子的机械速度和相对定子的速度分别是？",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "因果与证据"
    ],
    "hint": "差速是相对转子的速度。",
    "transfer": "若转子1620r/min会怎样？",
    "steps": [
      "n₁=1500，差速120r/min；两速度相加1500。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "1380、1500",
        "feedback": "把转子机械速度当作磁场相对速度。"
      },
      {
        "id": "b",
        "text": "120、1500",
        "feedback": "正确。"
      },
      {
        "id": "c",
        "text": "120、120",
        "feedback": "第二个还应加转子转速。"
      },
      {
        "id": "d",
        "text": "1380、120",
        "feedback": "两个参考系均混淆。"
      }
    ],
    "answer": [
      "b"
    ]
  },
  {
    "id": "em-ch5-depth-03",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-3"
    ],
    "title": "频率归算电流",
    "prompt": "转子静止电势60V/相，转子实际电阻0.3Ω，静止漏抗1.5Ω，s=.05。求实际转子相电流有效值。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "分别按实际频率和定子频率计算。",
    "transfer": "s→0时电流趋何值？",
    "steps": [
      "I₂=3/(0.3+j0.075)=60/(6+j1.5)。",
      "幅值=9.7014 A。"
    ],
    "type": "numeric",
    "answer": 9.70142500145332,
    "unit": "A",
    "tolerance": 0.02,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-04",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-4"
    ],
    "title": "转子铜耗与功率",
    "prompt": "一台平衡感应电机气隙功率7.5kW，转差率.06，求转子铜耗。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "P_Cu2=sPδ。",
    "transfer": "继续求机械转换功率。",
    "steps": [
      "0.06×7500=450W；机械转换为7050W。"
    ],
    "type": "numeric",
    "answer": 450,
    "unit": "W",
    "tolerance": 0.1,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-05",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-5"
    ],
    "title": "笼型归算守恒",
    "prompt": "某笼型等效转子24相、每相电流80A、等效相电阻0.00002Ω。定子为三相，归算电流4A/相。求归算转子每相电阻R′₂。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "铜耗相等，不直接拿匝比。",
    "transfer": "若转子电流加倍，同时归算电流也加倍，R′₂是否改变？",
    "steps": [
      "每侧总铜耗相同。",
      "24×80²×0.00002=3.072W，除以3×4²得0.064Ω。"
    ],
    "type": "numeric",
    "answer": 0.064,
    "unit": "Ω",
    "tolerance": 0.001,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-06",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-6"
    ],
    "title": "堵转阻抗",
    "prompt": "Y接电机堵转时线电压48V、线电流12A，三相功率432W。忽略励磁分流，求总串联漏抗X_k。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "统一到每相，X=√(Z²−R²)。",
    "transfer": "如果改Δ接，怎样换算线/相？",
    "steps": [
      "Zk=48/(√3×12)=2.3094Ω；Rk=432/(3×144)=1Ω。",
      "Xk=√(16/3−1)=2.0817Ω。"
    ],
    "type": "numeric",
    "answer": 2.0816659994661326,
    "unit": "Ω",
    "tolerance": 0.02,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-07",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-7"
    ],
    "title": "最大转矩与转差",
    "prompt": "忽略参数随滑差变化，戴维南电压、定子等效电阻与总漏抗不变，转子电阻增至两倍，电动区数学峰值如何变化？",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "因果与证据"
    ],
    "hint": "峰值由R₂/s对应的最优阻抗确定。",
    "transfer": "若新峰点超过s=1，实际起动电动区还能达到它吗？",
    "steps": [
      "s_m正比R′₂；Tmax不含R′₂。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "峰值两倍，s_m不变",
        "feedback": "峰值不依赖转子电阻。"
      },
      {
        "id": "b",
        "text": "峰值减半，s_m减半",
        "feedback": "峰值和位置判断均反。"
      },
      {
        "id": "c",
        "text": "峰值不变，s_m减半",
        "feedback": "位置应该增大。"
      },
      {
        "id": "d",
        "text": "峰值不变，s_m两倍",
        "feedback": "正确。峰位置向大滑差移动。"
      }
    ],
    "answer": [
      "d"
    ]
  },
  {
    "id": "em-ch5-depth-08",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-8"
    ],
    "title": "工作特性效率",
    "prompt": "三相平衡线电压380V、线电流10A、功率因数0.8，轴输出4kW。求效率百分数。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "有功输入是√3 U_L I_L cosφ。",
    "transfer": "空载功率因数低是否就等于效率低的定义？",
    "steps": [
      "P₁≈5265.43W；η=4000/P₁×100≈75.97%。"
    ],
    "type": "numeric",
    "answer": 75.9671406828455,
    "unit": "%",
    "tolerance": 0.05,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-09",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-9"
    ],
    "title": "星三角能否带载",
    "prompt": "正常Δ接电机直接起动转矩150N·m、线电流90A。负载最小起动转矩70N·m，电网只许60A。星三角起动可否同时满足？",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "因果与证据"
    ],
    "hint": "线电流、转矩约为直接Δ的1/3。",
    "transfer": "自耦理想抽头.75可满足吗？",
    "steps": [
      "星接线电流30A满足，但起动转矩50N·m，不满足70N·m。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "可以，两者均满足",
        "feedback": "漏掉起动转矩不足。"
      },
      {
        "id": "b",
        "text": "不行，电流合格，转矩不足",
        "feedback": "正确，不能只看电流。"
      },
      {
        "id": "c",
        "text": "不行，电流过大，转矩足够",
        "feedback": "电流和转矩都算错。"
      },
      {
        "id": "d",
        "text": "可以，起动转矩不变",
        "feedback": "降压转矩约按平方降低。"
      }
    ],
    "answer": [
      "b"
    ]
  },
  {
    "id": "em-ch5-depth-10",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-10"
    ],
    "title": "基频以下恒压频比",
    "prompt": "400V/50Hz四极电机忽略定子压降，30Hz恒V/f控制，线电压应为多少？",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "按线电压与频率比。",
    "transfer": "80Hz电压受限400V，磁通比例？",
    "steps": [
      "400/50×30=240V；同步转速900r/min。"
    ],
    "type": "numeric",
    "answer": 240,
    "unit": "V",
    "tolerance": 0.1,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-11",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-11"
    ],
    "title": "负序转子频率",
    "prompt": "60Hz感应机正常正序转差率0.03。定子存在负序电压，求该负序场导致的转子实际电流频率。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "负序滑差2−s。",
    "transfer": "负序电流会产生什么方向的平均转矩？",
    "steps": [
      "s_-=1.97；f_-=118.2Hz。"
    ],
    "type": "numeric",
    "answer": 118.2,
    "unit": "Hz",
    "tolerance": 0.05,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-12",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-12"
    ],
    "title": "单相电机起动机理",
    "prompt": "解释单相绕组为何在静止时净起动转矩为零，以及电容辅助绕组如何改善。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "建模与推理"
    ],
    "hint": "空间脉振乘时间余弦拆成双旋转波。",
    "transfer": "运行后 s_f 与 s_b 是否仍相等？",
    "steps": [
      "主绕组基波分为等幅反向旋转场。",
      "静止s_f=s_b=1，理想对称时转矩正负抵消。",
      "辅助绕组空间错轴、电容改变电流相位与幅值，可合成非脉振场；不是单纯提高电压。"
    ],
    "type": "open",
    "rubric": [
      "主绕组基波分为等幅反向旋转场。",
      "静止s_f=s_b=1，理想对称时转矩正负抵消。",
      "辅助绕组空间错轴、电容改变电流相位与幅值，可合成非脉振场；不是单纯提高电压。"
    ]
  },
  {
    "id": "em-ch5-depth-13",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-13"
    ],
    "title": "转子不平衡的附加空间波",
    "prompt": "50Hz感应机在s=.06运行，转子负序基波场对定子产生的对应基波时间频率为多少？",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "转子坐标负序速度−sn₁，转换到定子。",
    "transfer": "对应与主场的差频是多少？",
    "steps": [
      "场速度(1−2s)n₁，定子时间频率|1−2s|f₁=44Hz。",
      "与主场差6Hz。"
    ],
    "type": "numeric",
    "answer": 44,
    "unit": "Hz",
    "tolerance": 0.02,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  },
  {
    "id": "em-ch5-depth-14",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-14"
    ],
    "title": "星接转子断相",
    "prompt": "绕线转子星接无中性线，a相断线，b相电流I，c相−I。求正、负、零序分量并说明不能直接使用正常单相等效电路的原因。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "建模与推理"
    ],
    "hint": "对称分量变换，注意a=e^(j120°)。",
    "transfer": "若断的是笼条而不是绕组整相，边界是否仍是Ia=0？",
    "steps": [
      "I₀=0。",
      "I_+=(a−a²)I/3=jI/√3；I_-=−jI/√3。",
      "有两个序分量和不同空间波，正常对称等效假设不成立。"
    ],
    "type": "open",
    "rubric": [
      "I₀=0。",
      "I_+=(a−a²)I/3=jI/√3；I_-=−jI/√3。",
      "有两个序分量和不同空间波，正常对称等效假设不成立。"
    ]
  },
  {
    "id": "em-ch5-depth-15",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-15"
    ],
    "title": "发电区守恒",
    "prompt": "气隙功率−8kW、s=−0.025，转子铜耗和机械转换功率分别为何？",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "因果与证据"
    ],
    "hint": "铜耗必须为正，使用带符号功率。",
    "transfer": "若s=1.2且气隙功率+8kW，机械转换方向怎样？",
    "steps": [
      "P_Cu2=sPδ=+0.2kW；P_m=(1−s)Pδ=−8.2kW。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "−0.2、−7.8kW",
        "feedback": "铜耗不能为负。"
      },
      {
        "id": "b",
        "text": "+0.2、+7.8kW",
        "feedback": "发电区转换方向错。"
      },
      {
        "id": "c",
        "text": "+0.2、−8.2kW",
        "feedback": "正确；机械侧输入比气隙输出多铜耗。"
      },
      {
        "id": "d",
        "text": "−0.2、−8.2kW",
        "feedback": "铜耗方向错。"
      }
    ],
    "answer": [
      "c"
    ]
  },
  {
    "id": "em-ch5-depth-16",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-6"
    ],
    "title": "试验可识别性",
    "prompt": "仅一次空载和一次堵转测量，能否唯一识别铁耗、机械损耗、定子漏抗与转子漏抗四个值？说明原因与额外证据。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "建模与推理"
    ],
    "hint": "分别写损耗之和、漏抗之和。",
    "transfer": "若获得不同频率的堵转数据，参数随频率变化需要什么假设？",
    "steps": [
      "空载总损耗扣铜耗后仍为铁耗、机械等合量，需多电压外推或独立机械测量。",
      "堵转主要辨识总串联漏抗，无法唯一拆成X₁和X′₂。",
      "额外测量或设计约束、分配假设必须说明。"
    ],
    "type": "open",
    "rubric": [
      "空载总损耗扣铜耗后仍为铁耗、机械等合量，需多电压外推或独立机械测量。",
      "堵转主要辨识总串联漏抗，无法唯一拆成X₁和X′₂。",
      "额外测量或设计约束、分配假设必须说明。"
    ]
  },
  {
    "id": "em-ch5-depth-17",
    "course": "electrical-machines",
    "sections": [
      "exam-ch5",
      "book-5-15"
    ],
    "title": "直线感应机",
    "prompt": "50Hz直线感应电机极距0.15m，次级8.5m/s。求转差率（小数）。",
    "origin": "LN 原创诊断与变式：感应电机",
    "skills": [
      "推导计算"
    ],
    "hint": "行波同步速度2fτ。",
    "transfer": "若强迫次级达到16m/s，转差率符号如何？",
    "steps": [
      "vs=2×50×.15=15m/s；s=(15−8.5)/15=.43333。"
    ],
    "type": "numeric",
    "answer": 0.43333333333333335,
    "unit": "无量纲",
    "tolerance": 0.001,
    "rubric": [
      "方向、已知条件与公式正确",
      "数值、单位和中间量正确",
      "边界条件或守恒检查"
    ]
  }
]);
