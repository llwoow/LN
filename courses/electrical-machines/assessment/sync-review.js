/* LN chapter 6 discussion-based diagnostic; answer IDs are stable. */
window.LN_PRACTICE_BANK.questions.push(...[
  {
    "id": "em-sync-review-01",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-1"
    ],
    "title": "磁极数与同步转速",
    "type": "single",
    "prompt": "50 Hz、20 极同步发电机稳定运行，同步转速是多少？",
    "steps": [
      "20 极即 10 对极，nₛ=60×50/10=300 r/min。"
    ],
    "transfer": "如果保持转子不变、频率升至 60 Hz，转速与机械角速度如何变？",
    "skills": [
      "因果与证据"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.1 节使用的参考方向和前提。",
    "options": [
      {
        "id": "a",
        "text": "300 r/min",
        "feedback": "20 极即 10 对极，nₛ=60×50/10=300 r/min。"
      },
      {
        "id": "b",
        "text": "150 r/min",
        "feedback": "150 把 20 极当成 20 对极。"
      },
      {
        "id": "c",
        "text": "500 r/min",
        "feedback": "500 是 50 Hz、12 极的值。"
      },
      {
        "id": "d",
        "text": "600 r/min",
        "feedback": "600 等于把 20 极误当成 10 极。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-02",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-1"
    ],
    "title": "零转差与同步转矩",
    "type": "single",
    "prompt": "转子已有独立励磁磁场、同步电动机稳定带载时，转子与定子旋转磁场的转速关系是？",
    "steps": [
      "同步转矩来自两磁场相互作用，不要求以转差产生转子励磁。"
    ],
    "transfer": "负载突增到新的稳定点时，区分暂态转速变化与最终功角变化。",
    "skills": [
      "因果与证据"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.1 节使用的参考方向和前提。",
    "options": [
      {
        "id": "b",
        "text": "转子略慢，靠转差建立励磁",
        "feedback": "这是感应机带载的常见机理。"
      },
      {
        "id": "c",
        "text": "转子略快以持续产生电磁转矩",
        "feedback": "如稳态转速持久不同，则相角持续漂移，并非同步。"
      },
      {
        "id": "d",
        "text": "只有功率因数为 1 时转速才相同",
        "feedback": "功率因数反映 U 和 I 的相位关系，不决定是否同步。"
      },
      {
        "id": "a",
        "text": "两者相等，可以有固定非零相角",
        "feedback": "同步转矩来自两磁场相互作用，不要求以转差产生转子励磁。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-03",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-4"
    ],
    "title": "凸极转子磁阻与电抗",
    "type": "single",
    "prompt": "通常凸极同步机的直轴磁路比交轴气隙短，在哪个选项中磁阻和电抗都判断正确？",
    "steps": [
      "d 轴气隙较小，同样安匝能建立更大磁通，电感更大，所以 Xd > Xq。"
    ],
    "transfer": "若某转子气隙趋于均匀，画出两电抗之差的变化，并判断磁阻功率项。",
    "skills": [
      "因果与证据"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.4 节使用的参考方向和前提。",
    "options": [
      {
        "id": "c",
        "text": "Rmd < Rmq，Xd < Xq",
        "feedback": "这把磁阻与电抗当成同向变化。"
      },
      {
        "id": "d",
        "text": "Rmd > Rmq，Xd < Xq",
        "feedback": "两个关系都反了。"
      },
      {
        "id": "a",
        "text": "Rmd < Rmq，Xd > Xq",
        "feedback": "d 轴气隙较小，同样安匝能建立更大磁通，电感更大，所以 Xd > Xq。"
      },
      {
        "id": "b",
        "text": "Rmd > Rmq，Xd > Xq",
        "feedback": "d 轴气隙较小，磁阻不会更大。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-04",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-5"
    ],
    "title": "隐极机的功率极限",
    "type": "single",
    "prompt": "忽略电枢电阻，固定端电压与励磁，隐极同步发电机的理想三相电磁功率在下列哪个功角最大？",
    "steps": [
      "Pₑ 与 sin δ 成正比；90° 达峰，此处同步功率斜率已降到零。"
    ],
    "transfer": "如果加入正系数的磁阻 sin 2δ 项，90° 还一定是峰值吗？看斜率。",
    "skills": [
      "边界与反例"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.5 节使用的参考方向和前提。",
    "options": [
      {
        "id": "d",
        "text": "60°",
        "feedback": "60° 时约为峰值的 86.6%。"
      },
      {
        "id": "a",
        "text": "90°",
        "feedback": "Pₑ 与 sin δ 成正比；90° 达峰，此处同步功率斜率已降到零。"
      },
      {
        "id": "b",
        "text": "0°",
        "feedback": "零功角时 sin δ=0。"
      },
      {
        "id": "c",
        "text": "30°",
        "feedback": "30° 时只有一半峰值。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-05",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-10"
    ],
    "title": "过励时的无功方向",
    "type": "single",
    "prompt": "三相同步电动机在给定端电压和轴负载下过励，定子电流按流入正端为正。通常是哪种状态？",
    "steps": [
      "过励时无功电流换向，但电机仍可吸收有功驱动轴负载。"
    ],
    "transfer": "同步补偿机空轴运行时，为什么仍有非零有功输入？",
    "skills": [
      "边界与反例"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.10 节使用的参考方向和前提。",
    "options": [
      {
        "id": "a",
        "text": "超前功率因数，向电网提供无功",
        "feedback": "过励时无功电流换向，但电机仍可吸收有功驱动轴负载。"
      },
      {
        "id": "b",
        "text": "滞后功率因数，从电网吸收无功",
        "feedback": "这是通常的欠励状态。"
      },
      {
        "id": "c",
        "text": "电流为零且没有有功输入",
        "feedback": "带载时需有功，补偿机也需有功补损耗。"
      },
      {
        "id": "d",
        "text": "有功方向反转，变为发电机",
        "feedback": "无功换向并不意味着有功也换向。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-06",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-2"
    ],
    "title": "电枢反应的相角参照",
    "type": "single",
    "prompt": "以发电机电流流出正端为正。若电枢电流恰好滞后内部励磁电势 E₀ 90°，电枢反应属于哪种理想极限？",
    "steps": [
      "发电机按 E₀ 为参照，滞后 90° 时为去磁；相对 U 的滞后角不能直接替换它。"
    ],
    "transfer": "若 I 与 U 同相但 E₀ 超前 U 20°，能否仍说纯交磁？",
    "skills": [
      "边界与反例"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.2 节使用的参考方向和前提。",
    "options": [
      {
        "id": "b",
        "text": "助磁",
        "feedback": "超前 E₀ 90° 是助磁。"
      },
      {
        "id": "c",
        "text": "纯交磁",
        "feedback": "与 E₀ 同相的理想情况是交磁。"
      },
      {
        "id": "d",
        "text": "不能判断，必须知道端电压功率因数",
        "feedback": "题目已经给了所需内部电势相角。"
      },
      {
        "id": "a",
        "text": "去磁",
        "feedback": "发电机按 E₀ 为参照，滞后 90° 时为去磁；相对 U 的滞后角不能直接替换它。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-07",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-9"
    ],
    "title": "并网后调有功",
    "type": "single",
    "prompt": "已并入可近似为无穷大的电网，若希望增加该机稳态有功输出，首先应调什么？",
    "steps": [
      "在固定电网频率与端电压下，加机械输入，功角在暂态变化后调整到较大稳态值。"
    ],
    "transfer": "固定机械输入增励后，δ 为什么一般反而减小？",
    "skills": [
      "因果与证据"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.9 节使用的参考方向和前提。",
    "options": [
      {
        "id": "c",
        "text": "降低电网频率",
        "feedback": "这里的电网频率由大电网近似固定，单机不能把它当调节旋钮。"
      },
      {
        "id": "d",
        "text": "减小定子绕组电阻",
        "feedback": "绕组电阻不是正常有功调度量。"
      },
      {
        "id": "a",
        "text": "增大原动机输入功率",
        "feedback": "在固定电网频率与端电压下，加机械输入，功角在暂态变化后调整到较大稳态值。"
      },
      {
        "id": "b",
        "text": "只增大励磁且机械输入保持不变",
        "feedback": "机械输入不变时励磁主要改变无功。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-08",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-10"
    ],
    "title": "为什么需要辅助启动",
    "type": "single",
    "prompt": "只有同步转矩、初始静止、直接接通固定额定频率电源的同步电动机，通常为何不能自行启动？",
    "steps": [
      "旋转磁场反复扫过静止转子的极轴，正负同步转矩在理想模型下平均为零。阻尼绕组或变频能改变启动条件。"
    ],
    "transfer": "增加阻尼绕组后，启动初期的转矩是同步转矩还是感应转矩？",
    "skills": [
      "边界与反例"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.10 节使用的参考方向和前提。",
    "options": [
      {
        "id": "d",
        "text": "拆掉励磁绕组即可保持同步",
        "feedback": "没有励磁的普通电励磁机不能靠该同步转矩维持运行。"
      },
      {
        "id": "a",
        "text": "转矩方向交替，平均启动转矩近零",
        "feedback": "旋转磁场反复扫过静止转子的极轴，正负同步转矩在理想模型下平均为零。阻尼绕组或变频能改变启动条件。"
      },
      {
        "id": "b",
        "text": "固定频率下始终产生同向启动转矩",
        "feedback": "转子初始不跟随旋转场，转矩并不始终同向。"
      },
      {
        "id": "c",
        "text": "稳态转差率必须大于零",
        "feedback": "正常同步稳态转差等于零。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-09",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-5"
    ],
    "title": "功角区间的单调性",
    "type": "single",
    "prompt": "固定 U、E₀、Xs，忽略 Ra，在隐极机功角由 0° 增至 90° 过程中，电磁功率怎样变化？",
    "steps": [
      "sin δ 在 0° 到 90° 单调增大；斜率与 cos δ 成正比，不是常数。"
    ],
    "transfer": "给出一个 90° 以外的正功角，说明此时正功率与负斜率可以同时出现。",
    "skills": [
      "边界与反例"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.5 节使用的参考方向和前提。",
    "options": [
      {
        "id": "a",
        "text": "逐渐增大，但到 90° 斜率为零",
        "feedback": "sin δ 在 0° 到 90° 单调增大；斜率与 cos δ 成正比，不是常数。"
      },
      {
        "id": "b",
        "text": "逐渐减小",
        "feedback": "非负区间内 sin δ 不会随此区间角度增大而减小。"
      },
      {
        "id": "c",
        "text": "先增后减且最大在 45°",
        "feedback": "忽略磁阻项时 45° 不是峰值。"
      },
      {
        "id": "d",
        "text": "始终不变",
        "feedback": "固定转速不代表固定功角，也不代表固定功率。"
      }
    ],
    "answer": [
      "a"
    ]
  },
  {
    "id": "em-sync-review-10",
    "course": "electrical-machines",
    "sections": [
      "exam-ch6",
      "book-6-10"
    ],
    "title": "V 形曲线：电流为何先降后升",
    "type": "single",
    "prompt": "保持同步电动机有功与端电压近似不变，励磁从明显欠励扫过单位功率因数点到明显过励，电枢电流幅值如何变化？",
    "steps": [
      "有功电流约不变，无功电流的绝对值先减到零再增；电枢电流是两正交分量的合成。"
    ],
    "transfer": "若按另一个有功负载重新扫励磁，曲线最低点的电流如何随有功改变？",
    "skills": [
      "边界与反例"
    ],
    "origin": "LN 第六章复习讨论改编，教学诊断题。",
    "hint": "先回想第 6.10 节使用的参考方向和前提。",
    "options": [
      {
        "id": "b",
        "text": "一直增大",
        "feedback": "欠励逐渐改善时，无功电流绝对值减小。"
      },
      {
        "id": "c",
        "text": "一直减小",
        "feedback": "进入过励后，无功电流虽换向，绝对值会再增大。"
      },
      {
        "id": "d",
        "text": "始终不变",
        "feedback": "定有功只固定有功分量，不固定总幅值。"
      },
      {
        "id": "a",
        "text": "先减小后增大",
        "feedback": "有功电流约不变，无功电流的绝对值先减到零再增；电枢电流是两正交分量的合成。"
      }
    ],
    "answer": [
      "a"
    ]
  }
]);
