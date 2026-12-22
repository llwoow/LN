/* Original chapter 6 diagnostic complements existing review questions. */
window.LN_PRACTICE_BANK.questions.push(...[
  {
    "id": "em-ch6-depth-01",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-1"
    ],
    "title": "结构与选择",
    "prompt": "两台50Hz同步发电机：一台3000r/min汽轮机，一台125r/min水轮机。哪种结构组合更典型？",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "因果与证据"
    ],
    "hint": "先算极数，再考虑离心应力。",
    "transfer": "60Hz时两极转速是多少？",
    "steps": [
      "P=120f/n；汽轮机2极高速，常用隐极；水轮48极低速，常用凸极。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "汽轮凸极，水轮隐极",
        "feedback": "通常相反。"
      },
      {
        "id": "b",
        "text": "汽轮隐极，水轮凸极",
        "feedback": "正确；转速与机械结构决定。"
      },
      {
        "id": "c",
        "text": "两者只能用隐极",
        "feedback": "低速多极凸极常用。"
      },
      {
        "id": "d",
        "text": "两者只允许凸极",
        "feedback": "高速圆柱转子更常见。"
      }
    ],
    "answer": [
      "b"
    ]
  },
  {
    "id": "em-ch6-depth-02",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-2"
    ],
    "title": "直轴去磁分量",
    "prompt": "发电机流出电流1p.u.，功角δ=20°、端电压功率因数角φ=−30°（超前）。按去磁正方向计算I_d。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "I_d=I sin(δ+φ)。",
    "transfer": "若端电压功率因数为1，直轴分量一定为0吗？",
    "steps": [
      "ψ₀=−10°；I_d=sin(−10°)=−.17365p.u.，助磁。"
    ],
    "type": "numeric",
    "answer": -0.17364817766693033,
    "unit": "p.u.",
    "tolerance": 0.002,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-03",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-3"
    ],
    "title": "发电机电压相量",
    "prompt": "相端电压U=1 p.u.，发电机电流0.6−j0.8 p.u.，R_a忽略，X_s=.5 p.u.。求内部电势E₀的幅值。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "E₀=U+jX_sI。",
    "transfer": "若保持I方向改成电动机流入正端，E₀怎样变化？",
    "steps": [
      "jXi=.4+j.3。",
      "E₀=1.4+j.3；幅值√(1.96+.09)=1.4318。"
    ],
    "type": "numeric",
    "answer": 1.4317821063276353,
    "unit": "p.u.",
    "tolerance": 0.002,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-04",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-4"
    ],
    "title": "凸极机功角",
    "prompt": "U=1、I=.6−j.8 p.u.，R_a=0，X_q=.5、X_d=1.1 p.u.。求发电机功角δ（度）。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "先构造与q轴共线的E_Q=U+jX_qI。",
    "transfer": "X_d增大是否单独改变已知U、I的q轴方向？",
    "steps": [
      "E_Q=1.4+j.3，δ=atan2(.3,1.4)=12.0948°。"
    ],
    "type": "numeric",
    "answer": 12.094757077012103,
    "unit": "°",
    "tolerance": 0.02,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-05",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-5"
    ],
    "title": "凸极机功率",
    "prompt": "统一三相标幺基准，U=E₀=1，X_d=1.2、X_q=.6, δ=30°，忽略R。求发电机输出P。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "显极功率含sinδ和sin2δ。",
    "transfer": "Xd=Xq时磁阻功率项怎样？",
    "steps": [
      "P=sin30°/1.2+0.5(1/.6−1/1.2)sin60°≈.7775。"
    ],
    "type": "numeric",
    "answer": 0.7775105849101828,
    "unit": "p.u.",
    "tolerance": 0.003,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-06",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-6"
    ],
    "title": "饱和同步电抗",
    "prompt": "同一励磁电流下测得Y接空载线电压346.41V、稳态短路线电流80A，定子每相R_a=.25Ω。求饱和同步电抗。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "线电压除√3，线电流即相电流。",
    "transfer": "如气隙线相电压为240V，不饱和电抗为多少？",
    "steps": [
      "E_oc=200V/相，Zs=2.5Ω；Xs=√(6.25−.0625)≈2.4875Ω。"
    ],
    "type": "numeric",
    "answer": 2.48746859276655,
    "unit": "Ω",
    "tolerance": 0.003,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-07",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-7"
    ],
    "title": "波梯三角形计算",
    "prompt": "同速度额定相电流为40A，波梯三角形垂直高度20V（每相）；水平AD长度0.6A（励磁电流）。求波梯电抗。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "垂直段是电压，水平段是励磁电流。",
    "transfer": "若垂向改用线电压而电机Y接，如何换算？",
    "steps": [
      "X_p=20/40=.5Ω；0.6A表示等效励磁，不参与这个比值。"
    ],
    "type": "numeric",
    "answer": 0.5,
    "unit": "Ω",
    "tolerance": 0.002,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-08",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-8"
    ],
    "title": "外特性与调整特性",
    "prompt": "在同步发电机调整特性测量中，哪组实验条件和纵轴正确？",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "因果与证据"
    ],
    "hint": "与外特性互换固定量和读数量。",
    "transfer": "遇到超前负载，要如何判断所需励磁？",
    "steps": [
      "调整特性固定速度、端电压、功率因数，改变负载电流，记录If。"
    ],
    "type": "single",
    "options": [
      {
        "id": "a",
        "text": "固定速度和励磁，测端电压",
        "feedback": "这是外特性。"
      },
      {
        "id": "b",
        "text": "固定负载电流，测空载电压",
        "feedback": "不是定义的扫描变量。"
      },
      {
        "id": "c",
        "text": "只固定频率，测功率因数",
        "feedback": "不足以定义调整特性。"
      },
      {
        "id": "d",
        "text": "固定速度、端电压、功率因数，测励磁电流",
        "feedback": "正确。"
      }
    ],
    "answer": [
      "d"
    ]
  },
  {
    "id": "em-ch6-depth-09",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-9"
    ],
    "title": "并网固定有功",
    "prompt": "隐极机U=1、X=.8 p.u.，P=.8 p.u.保持不变，增励使E₀=1.4。求稳定小角支δ（度）。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "E₀sinδ=P X/U。",
    "transfer": "增励改变Q时δ是否保持原值？",
    "steps": [
      "sinδ=.64/1.4；稳定小角支δ=27.20°。"
    ],
    "type": "numeric",
    "answer": 27.20289441221443,
    "unit": "°",
    "tolerance": 0.02,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-10",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-10"
    ],
    "title": "V形曲线最小电流",
    "prompt": "同步电动机U=1、X_s=.6、输入有功P=.8 p.u.，忽略电阻。求单位功率因数时内部电势幅值。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "Q=0需E₀cosδ_m=U。",
    "transfer": "最小电流值是多少？",
    "steps": [
      "E₀sinδ_m=.48，cos投影=1；幅值√(1+.48²)=1.10923。"
    ],
    "type": "numeric",
    "answer": 1.1092339699089637,
    "unit": "p.u.",
    "tolerance": 0.002,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-11",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-11"
    ],
    "title": "单相接地故障",
    "prompt": "空载相电势1p.u.，故障点Z₁=j.25、Z₂=j.2、Z₀=j.15（含中性点路径），金属性a相接地。求故障相电流幅值。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "三序电流相等，a相电流是其三倍。",
    "transfer": "为什么此值不一定小于三相短路？",
    "steps": [
      "I_a=3/(j(.25+.2+.15))；幅值5.0p.u.。"
    ],
    "type": "numeric",
    "answer": 5,
    "unit": "p.u.",
    "tolerance": 0.003,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-12",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-12"
    ],
    "title": "突然短路初始对称量",
    "prompt": "空载预故障E₀=1.05 p.u.，X″_d=.15、X′_d=.3、X_d=1.5。求对称初始交流电流有效值。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "次暂态，而非稳态或峰值。",
    "transfer": "若故障相位引起直流偏置，瞬时初值与有效值一样吗？",
    "steps": [
      "I″=1.05/.15=7p.u.，不是瞬时峰值。"
    ],
    "type": "numeric",
    "answer": 7,
    "unit": "p.u.",
    "tolerance": 0.002,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-13",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-13"
    ],
    "title": "同步磁阻转矩",
    "prompt": "四极同步磁阻机，幅值不变dq变换，L_d=.08H、L_q=.03H，峰值坐标i_d=6A、i_q=8A。求电磁转矩。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "推导计算"
    ],
    "hint": "p=2，T=3/2 pΔL i_d i_q。",
    "transfer": "若i_q变为−8A如何？",
    "steps": [
      "1.5×2×.05×6×8=7.2N·m。"
    ],
    "type": "numeric",
    "answer": 7.2,
    "unit": "N·m",
    "tolerance": 0.01,
    "rubric": [
      "相量方向和已知条件正确",
      "公式及数值正确",
      "单位、模型边界及交叉校验"
    ]
  },
  {
    "id": "em-ch6-depth-14",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-7"
    ],
    "title": "波梯作图的证据条件",
    "prompt": "描述由空载、额定电流零功率因数曲线和短路点构造波梯三角形的过程，并说明曲线缺失时哪些值不可独立确定。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "建模与推理"
    ],
    "hint": "先找ZPF额定点A，AB是场电流而非电抗。",
    "transfer": "如果在另一电流下取得ZPF点，能否直接与额定短路If拼接？",
    "steps": [
      "A在ZPF，左移If_sc到B；从B平行气隙线与OCC交C，向水平线投影D。",
      "CD/Ia给X_p，AD给等效励磁电流。",
      "三条数据同速同电流口径；缺交点不能仅凭一个额定点得到漏抗和电枢反应分离。"
    ],
    "type": "open",
    "rubric": [
      "A在ZPF，左移If_sc到B；从B平行气隙线与OCC交C，向水平线投影D。",
      "CD/Ia给X_p，AD给等效励磁电流。",
      "三条数据同速同电流口径；缺交点不能仅凭一个额定点得到漏抗和电枢反应分离。"
    ]
  },
  {
    "id": "em-ch6-depth-15",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-12"
    ],
    "title": "短路初始连续条件",
    "prompt": "解释突然三相短路时，次暂态交流分量为何最大，以及为何还可能出现非周期直流分量。",
    "origin": "LN 原创诊断与变式：同步电机",
    "skills": [
      "建模与推理"
    ],
    "hint": "绕组磁链不能突变，不是额定电流瞬间变为永远恒定。",
    "transfer": "用X_d代替X″_d估算最初交流量会低估还是高估？",
    "steps": [
      "阻尼及励磁回路维持磁链，初期X″_d小于X′_d和X_d。",
      "交流对称分量随回路暂态衰减；直流偏置由故障相位和初始条件决定。",
      "有效值与瞬时峰值不同，不能只凭对称有效值断言实际峰值。"
    ],
    "type": "open",
    "rubric": [
      "阻尼及励磁回路维持磁链，初期X″_d小于X′_d和X_d。",
      "交流对称分量随回路暂态衰减；直流偏置由故障相位和初始条件决定。",
      "有效值与瞬时峰值不同，不能只凭对称有效值断言实际峰值。"
    ]
  }
]);
