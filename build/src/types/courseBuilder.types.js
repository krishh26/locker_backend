"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.convertToEnhancedUnit = exports.createUnit = exports.createGatewayUnit = exports.createStandardUnit = exports.createQualificationUnit = exports.createAssessmentCriterion = exports.createGatewayAssessmentCriterion = exports.createStandardAssessmentCriterion = exports.createQualificationAssessmentCriterion = exports.createLearningOutcome = exports.createGatewayLearningOutcome = exports.createStandardLearningOutcome = exports.createQualificationLearningOutcome = exports.AssessmentMethod = exports.CriterionType = void 0;
// Criterion type (to-do or to-know)
var CriterionType;
(function (CriterionType) {
    CriterionType["ToDo"] = "to-do";
    CriterionType["ToKnow"] = "to-know";
    CriterionType["Required"] = "req";
    CriterionType["Other"] = "other";
})(CriterionType || (exports.CriterionType = CriterionType = {}));
// Assessment method types
var AssessmentMethod;
(function (AssessmentMethod) {
    AssessmentMethod["PE"] = "pe";
    AssessmentMethod["DO"] = "do";
    AssessmentMethod["WT"] = "wt";
    AssessmentMethod["QA"] = "qa";
    AssessmentMethod["PS"] = "ps";
    AssessmentMethod["DI"] = "di";
    AssessmentMethod["SI"] = "si";
    AssessmentMethod["EE"] = "ee";
    AssessmentMethod["BA"] = "ba";
    AssessmentMethod["OT"] = "ot";
    AssessmentMethod["IPL"] = "ipl";
    AssessmentMethod["LO"] = "lo"; // Learning outcome
})(AssessmentMethod || (exports.AssessmentMethod = AssessmentMethod = {}));
// Create a qualification learning outcome
function createQualificationLearningOutcome(number, description = "") {
    return {
        id: `lo_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        number,
        description,
        assessment_criteria: []
    };
}
exports.createQualificationLearningOutcome = createQualificationLearningOutcome;
// Create a standard learning outcome
function createStandardLearningOutcome(number, description = "", moduleType = 'core') {
    return {
        id: `lo_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        number,
        description,
        moduleType,
        assessment_criteria: []
    };
}
exports.createStandardLearningOutcome = createStandardLearningOutcome;
// Create a gateway learning outcome
function createGatewayLearningOutcome(number, description = "", checkpointCategory = "") {
    return {
        id: `lo_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        number,
        description,
        checkpointCategory,
        assessment_criteria: []
    };
}
exports.createGatewayLearningOutcome = createGatewayLearningOutcome;
// function to create a learning outcome based on course type
function createLearningOutcome(number, description = "", courseType = 'Qualification') {
    switch (courseType) {
        case 'Standard':
            return createStandardLearningOutcome(number, description);
        case 'Gateway':
            return createGatewayLearningOutcome(number, description);
        case 'Qualification':
        default:
            return createQualificationLearningOutcome(number, description);
    }
}
exports.createLearningOutcome = createLearningOutcome;
// Create a qualification assessment criterion
function createQualificationAssessmentCriterion(number, title = "", description = "", type = CriterionType.ToDo, showOrder = 1) {
    const assessmentMethods = {};
    Object.values(AssessmentMethod).forEach(method => {
        assessmentMethods[method] = false;
    });
    return {
        id: `ac_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        number,
        title,
        description,
        type,
        showOrder,
        assessmentMethods,
        timesMet: 0
    };
}
exports.createQualificationAssessmentCriterion = createQualificationAssessmentCriterion;
// Create a standard assessment criterion
function createStandardAssessmentCriterion(number, title = "", description = "", criterionCategory = 'knowledge', type = CriterionType.ToDo, showOrder = 1, referenceNumber = "") {
    return {
        id: `ac_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        number,
        title,
        description,
        type,
        showOrder,
        criterionCategory,
        referenceNumber,
        timesMet: 0
    };
}
exports.createStandardAssessmentCriterion = createStandardAssessmentCriterion;
// Create a gateway assessment criterion
function createGatewayAssessmentCriterion(number, title = "", description = "", type = CriterionType.Required, showOrder = 1, evidenceRequired = true) {
    return {
        id: `ac_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        number,
        title,
        description,
        type,
        showOrder,
        isCompleted: false,
        evidenceRequired,
        timesMet: 0
    };
}
exports.createGatewayAssessmentCriterion = createGatewayAssessmentCriterion;
// function to create an assessment criterion based on course type
function createAssessmentCriterion(number, title = "", description = "", type = CriterionType.ToDo, showOrder = 1, courseType = 'Qualification') {
    switch (courseType) {
        case 'Standard':
            return createStandardAssessmentCriterion(number, title, description, 'knowledge', type, showOrder);
        case 'Gateway':
            return createGatewayAssessmentCriterion(number, title, description, type, showOrder);
        case 'Qualification':
        default:
            return createQualificationAssessmentCriterion(number, title, description, type, showOrder);
    }
}
exports.createAssessmentCriterion = createAssessmentCriterion;
// Create a qualification unit
function createQualificationUnit(id, title = "", unitRef = "") {
    return {
        id,
        title,
        unit_ref: unitRef,
        mandatory: "false",
        level: 0,
        glh: 0,
        credit_value: 0,
        learning_outcomes: [],
        subUnit: []
    };
}
exports.createQualificationUnit = createQualificationUnit;
// Create a standard unit
function createStandardUnit(id, title = "", componentRef = "") {
    return {
        id,
        title,
        component_ref: componentRef,
        mandatory: "false",
        learning_outcomes: [],
        subUnit: []
    };
}
exports.createStandardUnit = createStandardUnit;
// Create a gateway unit
function createGatewayUnit(id, title = "", sectionRef = "") {
    return {
        id,
        title,
        section_ref: sectionRef,
        isRequired: true,
        learning_outcomes: [],
        subUnit: []
    };
}
exports.createGatewayUnit = createGatewayUnit;
// function to create a unit based on course type
function createUnit(id, title = "", ref = "", courseType = 'Qualification') {
    switch (courseType) {
        case 'Standard':
            return createStandardUnit(id, title, ref);
        case 'Gateway':
            return createGatewayUnit(id, title, ref);
        case 'Qualification':
        default:
            return createQualificationUnit(id, title, ref);
    }
}
exports.createUnit = createUnit;
// Helper function to convert legacy unit structure to enhanced structure based on course type
function convertToEnhancedUnit(legacyUnit, courseType = 'Qualification') {
    let enhancedUnit;
    switch (courseType) {
        case 'Standard':
            enhancedUnit = {
                id: legacyUnit.id,
                title: legacyUnit.title,
                component_ref: legacyUnit.unit_ref || "",
                mandatory: legacyUnit.mandatory || "false",
                learning_outcomes: [],
                subUnit: legacyUnit.subUnit || []
            };
            break;
        case 'Gateway':
            enhancedUnit = {
                id: legacyUnit.id,
                title: legacyUnit.title,
                section_ref: legacyUnit.unit_ref || "",
                isRequired: legacyUnit.mandatory === "true",
                learning_outcomes: [],
                subUnit: legacyUnit.subUnit || []
            };
            break;
        case 'Qualification':
        default:
            enhancedUnit = {
                id: legacyUnit.id,
                unit_ref: legacyUnit.unit_ref || "",
                title: legacyUnit.title || "",
                mandatory: legacyUnit.mandatory || "false",
                level: legacyUnit.level || 0,
                glh: legacyUnit.glh || 0,
                credit_value: legacyUnit.credit_value || 0,
                learning_outcomes: [],
                subUnit: legacyUnit.subUnit || []
            };
            break;
    }
    // If there are subUnits, try to convert them to learning outcomes
    if (legacyUnit.subUnit && legacyUnit.subUnit.length > 0) {
        // Group subUnits by their first number to create learning outcomes
        const loGroups = {};
        legacyUnit.subUnit.forEach((subUnit) => {
            // Try to extract a number pattern like "1.1" from the subUnit
            const match = subUnit.title?.match(/^(\d+)\.(\d+)/);
            if (match) {
                const loNumber = match[1]; // e.g., "1" from "1.1"
                const acNumber = `${match[1]}.${match[2]}`; // e.g., "1.1"
                // Create learning outcome if it doesn't exist
                if (!loGroups[loNumber]) {
                    loGroups[loNumber] = createLearningOutcome(loNumber, "", courseType);
                }
                // Extract title from subUnit
                const title = subUnit.title.replace(/^\d+\.\d+\s*/, '');
                // Add assessment criterion with title and description based on course type
                if (courseType === 'Standard') {
                    loGroups[loNumber].assessment_criteria.push(createStandardAssessmentCriterion(acNumber, title, subUnit.description || title, 'knowledge', CriterionType.ToDo, parseInt(match[2]) // Use the second number as show order
                    ));
                }
                else if (courseType === 'Gateway') {
                    loGroups[loNumber].assessment_criteria.push(createGatewayAssessmentCriterion(acNumber, title, subUnit.description || title, CriterionType.Required, parseInt(match[2]) // Use the second number as show order
                    ));
                }
                else {
                    // Default to Qualification
                    loGroups[loNumber].assessment_criteria.push(createQualificationAssessmentCriterion(acNumber, title, subUnit.description || title, CriterionType.ToDo, parseInt(match[2]) // Use the second number as show order
                    ));
                }
            }
        });
        if (courseType === 'Standard') {
            enhancedUnit.learning_outcomes = Object.values(loGroups);
        }
        else if (courseType === 'Gateway') {
            enhancedUnit.learning_outcomes = Object.values(loGroups);
        }
        else {
            enhancedUnit.learning_outcomes = Object.values(loGroups);
        }
    }
    return enhancedUnit;
}
exports.convertToEnhancedUnit = convertToEnhancedUnit;
//# sourceMappingURL=courseBuilder.types.js.map