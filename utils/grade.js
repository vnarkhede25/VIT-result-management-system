function calculateSubjectResult(mse, ese) {
  const numericMse = Number(mse) || 0;
  const numericEse = Number(ese) || 0;
  const finalMarks = Number(((numericMse * 0.3) + (numericEse * 0.7)).toFixed(2));

  let grade = 'F';
  let gradePoints = 0;

  if (finalMarks >= 90) {
    grade = 'O';
    gradePoints = 10;
  } else if (finalMarks >= 80) {
    grade = 'A+';
    gradePoints = 9;
  } else if (finalMarks >= 70) {
    grade = 'A';
    gradePoints = 8;
  } else if (finalMarks >= 60) {
    grade = 'B+';
    gradePoints = 7;
  } else if (finalMarks >= 50) {
    grade = 'B';
    gradePoints = 6;
  } else if (finalMarks >= 40) {
    grade = 'C';
    gradePoints = 5;
  } else if (finalMarks >= 30) {
    grade = 'D';
    gradePoints = 4;
  }

  const passStatus = finalMarks >= 50 ? 'Pass' : 'Fail';

  return {
    mse: Number(numericMse.toFixed(2)),
    ese: Number(numericEse.toFixed(2)),
    finalMarks,
    grade,
    gradePoints,
    passStatus,
    percentage: finalMarks,
  };
}

function calculateSgpa(results) {
  if (!results || results.length === 0) return 0;

  const totalGradePoints = results.reduce((sum, item) => sum + Number(item.gradePoints || 0), 0);
  return Number((totalGradePoints / results.length).toFixed(2));
}

module.exports = {
  calculateSubjectResult,
  calculateSgpa,
};
